export const MAX_OUTPUT_TOKENS = 4500;
const DEFAULT_MODEL = "bonsai-27b";

function fail(name, status) {
  const err = new Error(name);
  err.name = name;
  if (status) err.status = status;
  return err;
}

// Bonsai만 부른다. 주소, 본문, 토큰은 로그에 남기지 않는다.
export async function callLLM(env, messages, opts = {}) {
  const base = String(env.OLLAMA_URL || "").replace(/\/+$/, "");
  if (!base) {
    console.error("ollama config", "missing-url");
    throw fail("OllamaConfigError");
  }

  const temperature = opts.temperature ?? 0;
  const headers = { "Content-Type": "application/json" };
  if (env.LLM_PROXY_TOKEN) headers.Authorization = `Bearer ${env.LLM_PROXY_TOKEN}`;

  let resp;
  try {
    resp = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: env.OLLAMA_MODEL || DEFAULT_MODEL,
        messages,
        stream: false,
        think: false,
        ...(opts.json ? { format: "json" } : {}),
        options: { temperature, num_predict: MAX_OUTPUT_TOKENS },
      }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch (err) {
    console.error("ollama fetch", err?.name || "Error");
    throw fail(err?.name || "Error");
  }

  if (!resp.ok) {
    console.error("ollama http", resp.status);
    try { await resp.body?.cancel(); } catch { /* 본문은 읽지 않는다 */ }
    throw fail("OllamaHTTPError", resp.status);
  }

  let data;
  try {
    data = await resp.json();
  } catch (err) {
    console.error("ollama json", err?.name || "Error");
    throw fail("OllamaJSONError");
  }

  const content = data?.message?.content;
  if (!content) {
    console.error("ollama empty");
    throw fail("OllamaEmptyError");
  }
  return content;
}
