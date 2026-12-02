// Simple in-memory sliding-window limiter (single server). Keyed by client IP and an optional bucket key.
const hits = new Map<string, number[]>();

export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
}

/** Returns seconds to wait if over the limit, else 0 (and records the hit). */
export function limit(key: string, max: number, windowMs: number): number {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return Math.ceil((windowMs - (now - list[0])) / 1000);
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3_600_000)) hits.delete(k);
  return 0;
}

export const tooMany = (retryAfterSec: number, error = "Çok fazla istek. Lütfen biraz sonra tekrar deneyin.") =>
  Response.json({ error, retryAfterSec }, { status: 429, headers: { "Retry-After": String(retryAfterSec) } });
