/**
 * ai-study-grader — Cloudflare Worker
 * POST /grade       작업형·서술형 (js/work.js)
 * POST /grade-text  서술형 (js/exam.js)
 * GET  /health
 *
 * Origin 허용 목록, IP 분당 제한, 본문 크기, 하루 20번(한국 시간) 뒤에 Bonsai로 채점한다.
 */

import { callLLM } from "./llm.js";
import { takeQuota } from "./quota.js";
import {
  normalizeTokens, extractStudentParts, compareSeq, clampScore,
  toText, stripFence, parseGradingResponse, capAnswer, MAX_ANSWER_CHARS,
} from "./grading-utils.js";

export { DailyQuota } from "./quota.js";

const MAX_QUESTION_CHARS = 2000;
const MAX_USER_ANSWER_CHARS = 4000;
const rateLimitBuckets = new Map();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") return preflight(request, env);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, model: env.OLLAMA_MODEL || "bonsai-27b" }, 200, origin, env);
    }

    if (!isAllowedOrigin(origin, env)) {
      return json({ error: "Forbidden origin" }, 403, origin, env);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!checkRateLimit(ip, env)) {
      return json({ error: "Rate limit exceeded. 1분 후 다시 시도해 주세요." }, 429, origin, env);
    }

    if (url.pathname === "/grade-text" && request.method === "POST") {
      return handleGradeText(request, env, origin, ip);
    }
    if (url.pathname === "/grade" && request.method === "POST") {
      return handleGrade(request, env, origin, ip);
    }
    return json({ error: "Not found" }, 404, origin, env);
  },
};

async function readJson(request, env, origin) {
  const text = await request.text();
  const bytes = new TextEncoder().encode(text).length;
  const maxBytes = Number(env.MAX_REQUEST_BYTES || 16384);
  if (bytes > maxBytes) {
    return { error: json({ error: `Payload too large (max ${maxBytes} bytes)` }, 413, origin, env) };
  }
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { error: json({ error: "Invalid JSON" }, 400, origin, env) };
  }
}

function lengthError(question, userAnswer) {
  if (String(question).length > MAX_QUESTION_CHARS) {
    return `question이 ${MAX_QUESTION_CHARS}자를 넘었어요.`;
  }
  if (String(userAnswer).length > MAX_USER_ANSWER_CHARS) {
    return `userAnswer가 ${MAX_USER_ANSWER_CHARS}자를 넘었어요.`;
  }
  return "";
}

async function withQuota(env, ip, origin, produce) {
  const limit = Number(env.DAILY_LIMIT || 20);
  let quota;
  try {
    quota = await takeQuota(env, ip);
  } catch (err) {
    console.error("quota failed", err?.name || "Error");
    return json({ error: "잠시 후 다시 시도해 주세요." }, 503, origin, env);
  }
  if (!quota.ok) {
    return json({
      error: `오늘 채점 횟수(${limit}번)를 다 썼어요. 한국 시간 0시에 다시 쓸 수 있어요.`,
      remaining: 0,
    }, 429, origin, env);
  }
  try {
    const result = await produce();
    return json({ ...result, remaining: quota.remaining }, 200, origin, env);
  } catch (err) {
    console.error("grade failed", err?.name || "Error", err?.status || "");
    return json({ error: "채점 서버 연결 실패" }, 502, origin, env);
  }
}

async function handleGradeText(request, env, origin, ip) {
  const read = await readJson(request, env, origin);
  if (read.error) return read.error;
  const { question, correctAnswer, userAnswer, criteria } = read.body || {};
  if (!question || !correctAnswer || !userAnswer) {
    return json({ error: "question, correctAnswer, userAnswer 필수" }, 400, origin, env);
  }
  const tooLong = lengthError(question, userAnswer);
  if (tooLong) return json({ error: tooLong }, 400, origin, env);

  return withQuota(env, ip, origin, async () => {
    const raw = await callLLM(env, buildGradingPrompt({ question, correctAnswer, userAnswer, criteria }), {
      json: true,
      temperature: 0,
    });
    return capAnswer(parseGradingResponse(raw), ["feedback"], MAX_ANSWER_CHARS);
  });
}

function buildGradingPrompt({ question, correctAnswer, userAnswer, criteria }) {
  return [
    {
      role: "system",
      content:
        "당신은 엄격하지만 공정한 한국어 교수 조교입니다. " +
        "학생 답안이 정답의 핵심 개념을 담고 있으면 정답으로 판정하세요. " +
        "용어 순서·표현 차이는 허용하되, 의미가 다르면 오답입니다. " +
        "반드시 다음 JSON 포맷으로만 응답하세요. 다른 텍스트 금지.\n" +
        '{"correct": true|false, "confidence": 0.0~1.0, "feedback": "한 문장 피드백"}',
    },
    {
      role: "user",
      content:
        `문제: ${question}\n` +
        `모범답안: ${correctAnswer}\n` +
        (criteria ? `채점 기준: ${criteria}\n` : "") +
        `학생 답안: ${userAnswer}\n\n` +
        "위 학생 답안을 채점하세요. JSON만 반환.",
    },
  ];
}

async function handleGrade(request, env, origin, ip) {
  const read = await readJson(request, env, origin);
  if (read.error) return read.error;
  const { gradeMode, type, question, modelAnswer, parts, rubric, userAnswer } = read.body || {};
  if (!question || !userAnswer) {
    return json({ error: "question, userAnswer 필수" }, 400, origin, env);
  }
  const tooLong = lengthError(question, userAnswer);
  if (tooLong) return json({ error: tooLong }, 400, origin, env);

  return withQuota(env, ip, origin, async () => {
    if (gradeMode === "exact" && Array.isArray(parts) && parts.length) {
      return gradeExact({ question, modelAnswer, parts, userAnswer }, env);
    }
    return gradeLLM({ type, question, modelAnswer, rubric, userAnswer }, env);
  });
}

async function gradeExact({ question, modelAnswer, parts, userAnswer }, env) {
  const studentParts = extractStudentParts(userAnswer, parts);
  const results = parts.map((p, i) => {
    const canon = normalizeTokens(p.seq, p.edge);
    const stud = normalizeTokens(studentParts[i] || "", p.edge);
    const cmp = compareSeq(canon, stud);
    return { label: p.label, ok: cmp.ok, matched: cmp.matched, total: canon.length, studLen: stud.length, issue: cmp.issue, canon, stud };
  });
  const allOk = results.every((r) => r.ok);
  const totalMatched = results.reduce((a, r) => a + r.matched, 0);
  const totalDenom = results.reduce((a, r) => a + Math.max(r.total, r.studLen), 0) || 1;
  const score = allOk ? 100 : Math.round((totalMatched / totalDenom) * 100);
  const verdict = allOk ? "정답" : score >= 50 ? "부분정답" : "오답";
  const publicParts = results.map((r) => ({ label: r.label, ok: r.ok, matched: r.matched, total: r.total, issue: r.issue }));

  if (allOk) {
    return capAnswer({
      ok: true, mode: "exact", verdict, score, parts: publicParts,
      good: "정확합니다. 순서가 모범답안과 완전히 일치해요.",
      fix: "", modelAnswer: modelAnswer || "",
    }, ["good", "fix"], MAX_ANSWER_CHARS);
  }

  const summary = results
    .map((r) => {
      if (r.ok) return `· ${r.label}: 정답 (전체=${r.canon.join(",")})`;
      const i = r.issue || {};
      let desc;
      if (i.type === "extra") desc = `정답 항목 ${r.total}개는 모두 맞았으나 뒤에 불필요한 항목 ${i.count}개가 더 붙음`;
      else if (i.type === "missing") desc = `정답 ${r.total}개 중 ${r.matched}개까지만 적어 ${i.count}개 부족`;
      else desc = `${i.at + 1}번째 항목부터 어긋남 — 그 자리 정답값='${i.correct ?? ""}', 학생값='${i.got ?? "없음"}'`;
      return `· ${r.label}: ${desc} | 전체 정답=${r.canon.join(",")} / 학생=${r.stud.join(",") || "없음"}`;
    })
    .join("\n");

  const messages = [
    { role: "system", content:
      "너는 학생의 답안을 1:1로 읽고 피드백하는 친절한 자료구조 조교다. " +
      "★가장 중요: 반드시 학생이 실제로 쓴 답(채점 결과의 '학생값')을 직접 언급하며 그 학생에게 말하듯 2인칭으로 피드백하라. " +
      "'N번째에 X라고 쓰셨는데 거기는 Y가 맞아요'처럼 학생 답과 정답을 비교해 설명하라. 학생 답을 읽지 않고 정답만 일반적으로 늘어놓는 '답정너'식 설명은 절대 금지. " +
      "아래 '채점 결과'(정오·위치·정답값·학생값)는 확정 사실이니 바꾸지 마라. 정답값은 채점 결과에 적힌 것을 그대로 쓰고(순회·정렬을 직접 다시 계산하지 마라, 틀릴 위험), 모범답안 밖 사실은 지어내지 마라. " +
      "good: 학생이 실제로 맞게 쓴 부분을 콕 집어 칭찬(예: '전위·중위는 …로 정확히 쓰셨어요'). " +
      "fix: 줄바꿈(\\n)으로 단계를 나눠 — ① 학생이 몇 번째에 무엇('학생값')을 썼고 거기 정답은 무엇('정답값')인지, ② 왜 그 값이 와야 하는지 규칙·개념(예: 후위는 자식 다 본 뒤 부모), ③ 학생이 헷갈렸을 이유 추정 + 팁 + 격려. " +
      "채점 결과가 '불필요한 항목이 더 붙음'이면 '여기까지는 맞는데 뒤에 덧붙인 …만 빼면 돼요'라고, '부족'이면 어디까지 맞고 무엇이 빠졌는지 알려줘라. " +
      "good·fix는 각각 하나의 문자열이어야 한다(배열·객체 금지, 여러 단계는 \\n 줄바꿈). " +
      '반드시 JSON만 출력: {"good":"...","fix":"..."}' },
    { role: "user", content:
      `문제: ${question}\n모범답안: ${modelAnswer || ""}\n채점 결과(확정):\n${summary}\n학생 답안: ${userAnswer}\n\n위 채점 결과를 바탕으로 자세하고 친절하게 첨삭해라. JSON만 반환.` },
  ];

  const raw = await callLLM(env, messages, { json: true, temperature: 0.2 });
  let fb = { good: "", fix: "" };
  try { fb = JSON.parse(stripFence(raw)); } catch { /* 해석 실패 시 아래 기본 문장 */ }

  return capAnswer({
    ok: true, mode: "exact", verdict, score, parts: publicParts,
    good: toText(fb.good) || "부분적으로 맞았어요.",
    fix: toText(fb.fix) || summary,
    modelAnswer: modelAnswer || "",
  }, ["good", "fix"], MAX_ANSWER_CHARS);
}

async function gradeLLM({ question, modelAnswer, rubric, userAnswer }, env) {
  const rubricText = Array.isArray(rubric) && rubric.length
    ? rubric.map((r, i) => `${i + 1}. ${r}`).join("\n")
    : "(루브릭 없음 — 모범답안 기준으로 핵심 일치 여부 평가)";
  const messages = [
    { role: "system", content:
      "너는 학생의 서술 답안을 1:1로 읽고 피드백하는 친절한 한국어 자료구조 조교다. " +
      "★가장 중요: 반드시 학생이 실제로 쓴 문장을 인용·언급하며('~라고 쓰셨는데') 그 학생에게 말하듯 2인칭으로 평가하라. 학생 답과 무관하게 모범답안만 늘어놓는 '답정너'식 설명은 절대 금지. " +
      "채점은 루브릭·모범답안에 비춰 공정하게(표현이 달라도 핵심 맞으면 인정), 모범답안·루브릭 밖 사실은 지어내지 마라. " +
      "good: 학생이 실제로 잘 쓴 부분을 인용하며 칭찬. " +
      "fix: 줄바꿈(\\n)으로 항목을 나눠, 학생이 놓치거나 틀린 루브릭마다 ① 학생 답에 무엇이 빠졌/틀렸는지, ② 왜 중요한지, ③ 올바른 서술 예시. 마지막에 격려. " +
      "good·fix는 각각 하나의 문자열이어야 한다(배열·객체 금지, 여러 단계는 \\n 줄바꿈). " +
      '반드시 JSON만 출력: {"score":0~100,"verdict":"정답|부분정답|오답","hits":[{"point":"루브릭 항목","hit":true|false}],"good":"...","fix":"..."}' },
    { role: "user", content:
      `문제: ${question}\n채점 기준(루브릭):\n${rubricText}\n모범답안: ${modelAnswer || ""}\n학생 답안: ${userAnswer}\n\n자세하고 친절하게 평가·첨삭해라. JSON만 반환.` },
  ];

  const raw = await callLLM(env, messages, { json: true, temperature: 0.2 });
  let parsed;
  try {
    parsed = JSON.parse(stripFence(raw));
  } catch {
    return {
      ok: true, mode: "llm", verdict: "채점불가", score: 0, good: "",
      fix: "채점 응답을 해석하지 못했습니다. 다시 시도해 주세요.",
      modelAnswer: modelAnswer || "",
    };
  }
  return capAnswer({
    ok: true, mode: "llm",
    verdict: String(parsed.verdict || "부분정답"),
    score: clampScore(parsed.score),
    rubricHits: Array.isArray(parsed.hits) ? parsed.hits : [],
    good: toText(parsed.good),
    fix: toText(parsed.fix),
    modelAnswer: modelAnswer || "",
  }, ["good", "fix"], MAX_ANSWER_CHARS);
}

function isAllowedOrigin(origin, env) {
  const allowlist = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return allowlist.includes(origin);
}

function checkRateLimit(ip, env) {
  const limit = Number(env.RATE_LIMIT_PER_MINUTE || 20);
  const now = Date.now();
  const bucket = rateLimitBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

function preflight(request, env) {
  const origin = request.headers.get("Origin") || "";
  return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
}

function corsHeaders(origin, env) {
  const allowed = isAllowedOrigin(origin, env) ? origin : "";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(obj, status, origin, env) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin, env) },
  });
}
