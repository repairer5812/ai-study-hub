import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import worker, { DailyQuota as ExportedQuota } from "../src/index.js";
import { consume, kstDate, DailyQuota } from "../src/quota.js";

const ORIGIN = "https://study.example";
const OLLAMA_URL = "http://ollama.test";
const TOKEN = "test-proxy-token";
const NOTICE = "\n…(A4 5장 분량에서 잘렸습니다)";
const DAILY_MSG = "오늘 채점 횟수(20번)를 다 썼어요. 한국 시간 0시에 다시 쓸 수 있어요.";

let ipSeq = 0;
const originalFetch = globalThis.fetch;

function nextIp() {
  ipSeq += 1;
  return `203.0.113.${ipSeq}`;
}

function baseEnv(extra = {}) {
  return {
    ALLOWED_ORIGINS: ORIGIN,
    OLLAMA_URL,
    LLM_PROXY_TOKEN: TOKEN,
    DAILY_LIMIT: "20",
    RATE_LIMIT_PER_MINUTE: "1000",
    MAX_REQUEST_BYTES: "16384",
    DAILY_QUOTA: memoryQuota(),
    ...extra,
  };
}

function wrapNames(binding, seen) {
  return {
    idFromName(name) {
      seen.push(name);
      return binding.idFromName(name);
    },
    get(id) {
      return binding.get(id);
    },
  };
}

function memoryQuota() {
  const byId = new Map();
  return {
    idFromName(name) {
      return name;
    },
    get(id) {
      let inst = byId.get(id);
      if (!inst) {
        const saved = new Map();
        inst = new DailyQuota({
          storage: {
            async get(key) { return saved.get(key); },
            async put(key, value) { saved.set(key, value); },
          },
        }, {});
        byId.set(id, inst);
      }
      return {
        fetch(input, init) {
          const request = input instanceof Request ? input : new Request(input, init);
          return inst.fetch(request);
        },
      };
    },
  };
}

function installFetch(content) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: String(url), init, body });
    if (typeof content === "function") return content();
    return new Response(JSON.stringify({ message: { content } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  return calls;
}

function gradeBody(over = {}) {
  return {
    gradeMode: "llm",
    question: "오버피팅이란?",
    userAnswer: "훈련 데이터에만 맞는 현상",
    modelAnswer: "새 데이터에서 일반화가 떨어진다",
    ...over,
  };
}

function post(pathname, body, opts = {}) {
  const ip = opts.ip || nextIp();
  const origin = opts.origin || ORIGIN;
  const headers = opts.headers || {};
  const env = opts.env || baseEnv();
  return worker.fetch(new Request(`https://grader.test${pathname}`, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": ip,
      ...headers,
    },
    body: JSON.stringify(body),
  }), env);
}

describe("quota pure", () => {
  it("같은 날 20번은 모두 ok이고 마지막 remaining은 0", () => {
    let stored = null;
    let last;
    for (let i = 0; i < 20; i++) {
      last = consume(stored, "2026-12-10", 20);
      assert.equal(last.ok, true);
      stored = last.next;
    }
    assert.equal(last.remaining, 0);
    assert.equal(stored.count, 20);
  });

  it("21번째는 ok false", () => {
    const stored = { date: "2026-12-10", count: 20 };
    const denied = consume(stored, "2026-12-10", 20);
    assert.equal(denied.ok, false);
    assert.equal(denied.remaining, 0);
    assert.deepEqual(denied.next, stored);
  });

  it("저장값 날짜가 어제면 count 1로 다시 시작", () => {
    const next = consume({ date: "2026-12-08", count: 20 }, "2026-12-09", 20);
    assert.equal(next.ok, true);
    assert.deepEqual(next.next, { date: "2026-12-09", count: 1 });
  });

  it("kstDate는 한국 시간 날짜", () => {
    assert.equal(kstDate(Date.parse("2026-12-09T15:30:00.000Z")), "2026-12-10");
  });

  it("워커가 DailyQuota를 다시 export한다", () => {
    assert.equal(ExportedQuota, DailyQuota);
  });
});

describe("http", { concurrency: false }, () => {
  beforeEach(() => {
    globalThis.fetch = async () => {
      throw new Error("unexpected outbound fetch");
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("같은 IP 21번째 /grade는 429이고 Ollama를 부르지 않는다", async () => {
    const calls = installFetch(JSON.stringify({
      score: 80, verdict: "부분정답", good: "핵심을 썼어요.", fix: "일반화를 덧붙이세요.",
    }));
    const env = baseEnv();
    const ip = nextIp();
    for (let i = 0; i < 20; i++) {
      const res = await post("/grade", gradeBody(), { ip, env });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.remaining, 19 - i);
    }
    assert.equal(calls.length, 20);
    const blocked = await post("/grade", gradeBody(), { ip, env });
    assert.equal(blocked.status, 429);
    assert.deepEqual(await blocked.json(), { error: DAILY_MSG, remaining: 0 });
    assert.equal(calls.length, 20);
  });

  it("다른 IP는 따로 센다", async () => {
    installFetch(JSON.stringify({ score: 80, verdict: "정답", good: "좋아요.", fix: "" }));
    const env = baseEnv();
    const seen = [];
    env.DAILY_QUOTA = wrapNames(env.DAILY_QUOTA, seen);
    const ipA = nextIp();
    const ipB = nextIp();
    for (let i = 0; i < 20; i++) {
      assert.equal((await post("/grade", gradeBody(), { ip: ipA, env })).status, 200);
    }
    const other = await post("/grade", gradeBody(), { ip: ipB, env });
    assert.equal(other.status, 200);
    assert.equal((await other.json()).remaining, 19);
    const again = await post("/grade", gradeBody(), { ip: ipA, env });
    assert.equal(again.status, 429);
    assert.ok(seen.length >= 2);
    assert.ok(seen.every((name) => name !== ipA && name !== ipB && /^[0-9a-f]{64}$/.test(name)));
  });

  it("/grade-text는 Bonsai로 가고 Bearer 토큰을 붙인다", async () => {
    const calls = installFetch(JSON.stringify({
      correct: true, confidence: 0.8, feedback: "핵심이 있습니다.",
    }));
    const res = await post("/grade-text", {
      question: "오버피팅을 설명하시오",
      correctAnswer: "일반화가 떨어진다",
      userAnswer: "훈련은 맞지만 새 데이터에서 성능이 나쁘다",
    });
    assert.equal(res.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${OLLAMA_URL}/api/chat`);
    assert.equal(calls[0].body.model, "bonsai-27b");
    assert.equal(calls[0].init.headers.Authorization, `Bearer ${TOKEN}`);
    assert.equal(calls[0].body.options.num_predict, 4500);
    assert.equal(calls[0].body.options.temperature, 0);
    assert.equal(calls[0].body.format, "json");
    const data = await res.json();
    assert.equal(data.correct, true);
    assert.equal(typeof data.remaining, "number");
  });

  it("LLM 요청은 num_predict 4500과 /api/chat이다", async () => {
    const calls = installFetch(JSON.stringify({
      score: 70, verdict: "부분정답", good: "일부 맞음", fix: "나머지를 보완",
    }));
    assert.equal((await post("/grade", gradeBody())).status, 200);
    assert.equal(calls[0].url, `${OLLAMA_URL}/api/chat`);
    assert.equal(calls[0].body.options.num_predict, 4500);
    assert.equal(calls[0].body.stream, false);
    assert.equal(calls[0].body.think, false);
  });

  it("good과 fix 합이 A4 5장을 넘으면 뒤에서 자른다", async () => {
    const good = "A".repeat(6000);
    const fix = "B".repeat(6000);
    installFetch(JSON.stringify({ score: 10, verdict: "오답", good, fix }));
    const res = await post("/grade", gradeBody());
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.good, good);
    assert.equal(data.fix, "B".repeat(3000) + NOTICE);
    assert.ok(data.good.length + data.fix.length <= 9000 + NOTICE.length);
    assert.ok(data.fix.includes(NOTICE));
  });

  it("Content-Length 없이 20000바이트면 413", async () => {
    const payload = "x".repeat(20000);
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(payload));
        controller.close();
      },
    });
    const ip = nextIp();
    const req = new Request("https://grader.test/grade", {
      method: "POST",
      headers: { Origin: ORIGIN, "CF-Connecting-IP": ip },
      body: stream,
      duplex: "half",
    });
    assert.equal(req.headers.get("content-length"), null);
    const res = await worker.fetch(req, baseEnv());
    assert.equal(res.status, 413);
  });

  it("userAnswer 4001자면 400이고 횟수를 쓰지 않는다", async () => {
    const calls = installFetch("{}");
    const env = baseEnv();
    const ip = nextIp();
    const res = await post("/grade", gradeBody({ userAnswer: "가".repeat(4001) }), { ip, env });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /userAnswer/);
    assert.equal(calls.length, 0);
    installFetch(JSON.stringify({ score: 80, verdict: "정답", good: "좋아요.", fix: "" }));
    const next = await post("/grade", gradeBody(), { ip, env });
    assert.equal(next.status, 200);
    assert.equal((await next.json()).remaining, 19);
  });

  it("question 2001자면 400", async () => {
    const res = await post("/grade", gradeBody({ question: "문".repeat(2001) }));
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /question/);
  });

  it("허용되지 않은 Origin은 403", async () => {
    const res = await post("/grade", gradeBody(), { origin: "https://evil.example" });
    assert.equal(res.status, 403);
  });

  it("grade-text JSON 해석 실패는 고정 문구", async () => {
    const raw = "모델 원문 RAW-NOT-JSON 입니다";
    installFetch(raw);
    const res = await post("/grade-text", {
      question: "설명하시오",
      correctAnswer: "정답",
      userAnswer: "학생의 충분한 길이의 답안입니다",
    });
    const data = await res.json();
    assert.equal(data.feedback, "채점 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
    assert.equal(data.correct, false);
    assert.equal(data.confidence, 0);
    assert.equal(JSON.stringify(data).includes("RAW-NOT-JSON"), false);
  });

  it("터널이 꺼지면 502이고 detail과 주소가 없다", async () => {
    globalThis.fetch = async () => {
      throw new TypeError(`connect failed ${OLLAMA_URL}/api/chat`);
    };
    const logs = [];
    const prev = console.error;
    console.error = (...args) => { logs.push(args.map((x) => String(x)).join(" ")); };
    try {
      const res = await post("/grade-text", {
        question: "설명하시오",
        correctAnswer: "정답",
        userAnswer: "학생의 충분한 길이의 답안입니다",
      });
      const text = await res.text();
      assert.equal(res.status, 502);
      assert.deepEqual(JSON.parse(text), { error: "채점 서버 연결 실패" });
      assert.equal(text.includes("detail"), false);
      assert.equal(text.includes(OLLAMA_URL), false);
      assert.equal(text.includes(TOKEN), false);
      const logged = logs.join("\n");
      assert.equal(logged.includes(OLLAMA_URL), false);
      assert.equal(logged.includes(TOKEN), false);
      assert.equal(logged.includes("connect failed"), false);
    } finally {
      console.error = prev;
    }
  });

  it("/health는 모델만 알린다", async () => {
    const res = await worker.fetch(new Request("https://grader.test/health"), baseEnv());
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.model, "bonsai-27b");
    assert.equal(Object.hasOwn(data, "provider"), false);
  });
});
