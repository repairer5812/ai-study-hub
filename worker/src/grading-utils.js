export const A4_PAGE_CHARS = 1800;
export const MAX_ANSWER_PAGES = 5;
export const MAX_ANSWER_CHARS = A4_PAGE_CHARS * MAX_ANSWER_PAGES;

const CAP_NOTE = "\n…(A4 5장 분량에서 잘렸습니다)";

// 모델이 만든 글의 합이 max를 넘으면 뒤 칸부터 잘라, 잘린 칸 끝에 안내를 붙인다.
export function capAnswer(obj, keys, max) {
  const texts = keys.map((key) => toText(obj[key]));
  const total = texts.reduce((sum, text) => sum + text.length, 0);
  if (total <= max) return obj;

  let over = total - max;
  const cut = new Array(texts.length).fill(false);
  for (let i = texts.length - 1; i >= 0 && over > 0; i--) {
    const n = Math.min(texts[i].length, over);
    if (n <= 0) continue;
    texts[i] = texts[i].slice(0, texts[i].length - n);
    cut[i] = true;
    over -= n;
  }

  const out = { ...obj };
  for (let i = 0; i < keys.length; i++) {
    out[keys[i]] = cut[i] ? texts[i] + CAP_NOTE : texts[i];
  }
  return out;
}

// 시퀀스 정규화: 대괄호/괄호/화살표 제거, 쉼표·공백·가운뎃점으로 분리, 소문자화.
// edge=true면 간선 토큰(A-B)을 두 정점 정렬로 정규화해 A-B=B-A 동일 취급.
export function normalizeTokens(s, edge = false) {
  let toks = String(s || "")
    .replace(/[[\]()（）]/g, " ")
    .replace(/[→]/g, " ")
    .split(/[,\s·:]+/)
    .map((t) => t.replace(/^[.;]+|[.;]+$/g, "").trim().toLowerCase())
    .filter((t) => t && /[a-z0-9]/.test(t));
  if (edge) {
    toks = toks.map((t) => (t.includes("-") ? t.split("-").map((x) => x.trim()).filter(Boolean).sort().join("-") : t));
  }
  return toks;
}

// 학생 답안을 부분(label)별 텍스트로 분리: 라벨 첫 단어로 위치 탐색, 못 찾으면 줄 순서
export function extractStudentParts(userAnswer, parts) {
  const text = String(userAnswer || "");
  if (parts.length === 1) return [text];
  const keys = parts.map((p) => String(p.label).split(/[\s(（]/)[0]);
  const positions = keys.map((k) => text.toLowerCase().indexOf(k.toLowerCase()));
  if (positions.every((p) => p < 0)) {
    const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    return parts.map((_, i) => lines[i] || "");
  }
  const order = positions.map((pos, i) => ({ i, pos })).filter((x) => x.pos >= 0).sort((a, b) => a.pos - b.pos);
  const out = new Array(parts.length).fill("");
  for (let j = 0; j < order.length; j++) {
    const cur = order[j];
    const start = cur.pos + keys[cur.i].length;
    const end = j + 1 < order.length ? order[j + 1].pos : text.length;
    out[cur.i] = text.slice(start, end);
  }
  return out;
}

export function compareSeq(canon, stud) {
  let matched = 0;
  const n = Math.min(canon.length, stud.length);
  while (matched < n && canon[matched] === stud[matched]) matched++;
  const ok = matched === canon.length && stud.length === canon.length;
  let issue = null;
  if (!ok) {
    if (matched < n) issue = { type: "wrong", at: matched, correct: canon[matched], got: stud[matched] };
    else if (stud.length > canon.length) issue = { type: "extra", at: canon.length, count: stud.length - canon.length };
    else issue = { type: "missing", at: stud.length, count: canon.length - stud.length };
  }
  return { ok, matched, issue };
}

export function clampScore(v) {
  const n = Math.round(Number(v));
  return Number.isNaN(n) ? 0 : Math.max(0, Math.min(100, n));
}

export function toText(v) {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map(toText).filter(Boolean).join("\n");
  if (typeof v === "object") return Object.values(v).map(toText).filter(Boolean).join(" ");
  return String(v);
}

export function stripFence(t) {
  return String(t).replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

export function parseGradingResponse(rawText) {
  try {
    const parsed = JSON.parse(stripFence(rawText));
    return {
      correct: Boolean(parsed.correct),
      confidence: clamp01(parsed.confidence ?? 0.5),
      feedback: String(parsed.feedback || ""),
    };
  } catch {
    return {
      correct: false,
      confidence: 0,
      feedback: "채점 응답을 해석하지 못했습니다. 다시 시도해 주세요.",
    };
  }
}

function clamp01(v) {
  const n = Number(v);
  if (Number.isNaN(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}
