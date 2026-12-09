export function kstDate(nowMs) {
  return new Date(nowMs + 9 * 3600_000).toISOString().slice(0, 10);
}

// 저장값과 오늘 날짜, 한도로 다음 저장값과 결과를 낸다.
export function consume(stored, today, limit) {
  const count = stored && stored.date === today ? stored.count : 0;
  if (count >= limit) return { next: { date: today, count }, ok: false, remaining: 0 };
  return { next: { date: today, count: count + 1 }, ok: true, remaining: limit - count - 1 };
}

export class DailyQuota {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ ok: false }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }
    const body = await request.json();
    const limit = Number(body.limit);
    const stored = await this.state.storage.get("q");
    const { next, ok, remaining } = consume(stored, kstDate(Date.now()), limit);
    await this.state.storage.put("q", next);
    return new Response(JSON.stringify({ ok, remaining }), {
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function takeQuota(env, ip) {
  if (!env.DAILY_QUOTA) return { ok: true, remaining: null };
  const limit = Number(env.DAILY_LIMIT || 20);
  const id = env.DAILY_QUOTA.idFromName(await sha256Hex(ip));
  const resp = await env.DAILY_QUOTA.get(id).fetch("https://quota/consume", {
    method: "POST",
    body: JSON.stringify({ limit }),
  });
  return resp.json();
}
