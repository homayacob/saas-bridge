// Local-only key setup: writes .env.local from the /setup form and checks each key live.
// Disabled on Vercel / production so keys can never be posted to the public site.
import { promises as fs } from "fs";
import path from "path";

const KEYS = ["SCRAPEDO_TOKEN", "WIRO_API_KEY", "WIRO_API_SECRET", "FAL_KEY"] as const;
type KeyName = (typeof KEYS)[number];

function localOnly(req: Request) {
  if (process.env.VERCEL || process.env.NODE_ENV === "production") return false;
  // Anything arriving through a tunnel/proxy (Cloudflare, etc.) is public traffic: refuse.
  const h = req.headers;
  if (h.get("cf-ray") || h.get("cf-connecting-ip") || h.get("x-forwarded-for") || h.get("x-forwarded-host") || h.get("cdn-loop")) return false;
  const host = (h.get("host") ?? "").split(":")[0];
  return host === "localhost" || host === "127.0.0.1";
}

async function check(name: "scrapedo" | "wiro" | "fal", v: Record<KeyName, string>) {
  try {
    if (name === "scrapedo") {
      const r = await fetch(`https://api.scrape.do/info?token=${encodeURIComponent(v.SCRAPEDO_TOKEN)}`, { signal: AbortSignal.timeout(10000) });
      const t = await r.text();
      if (!r.ok) return { ok: false, detail: `HTTP ${r.status}` };
      let credits: string | undefined;
      try {
        const j = JSON.parse(t);
        credits = String(j.RemainingMonthlyRequest ?? j.remainingMonthlyRequest ?? j.RemainingRequest ?? "");
      } catch {}
      return { ok: true, detail: credits ? `kalan kredi: ${credits}` : "geçerli" };
    }
    if (name === "wiro") {
      const auth = v.WIRO_API_SECRET ? `${v.WIRO_API_KEY}:${v.WIRO_API_SECRET}` : v.WIRO_API_KEY;
      const r = await fetch("https://llm.wiro.ai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: process.env.WIRO_MODEL || "openai/gpt-5-6-luna", max_completion_tokens: 200, messages: [{ role: "user", content: "Sadece 'tamam' yaz." }] }),
        signal: AbortSignal.timeout(30000),
      });
      if (r.ok) return { ok: true, detail: "geçerli" };
      const j = await r.json().catch(() => ({}));
      return { ok: false, detail: j?.error?.message ?? `HTTP ${r.status}` };
    }
    const r = await fetch("https://queue.fal.run/fal-ai/nano-banana/requests/00000000-0000-0000-0000-000000000000/status", {
      headers: { Authorization: `Key ${v.FAL_KEY}` },
      signal: AbortSignal.timeout(10000),
    });
    if (r.status === 401 || r.status === 403) return { ok: false, detail: `HTTP ${r.status} (anahtar reddedildi)` };
    return { ok: true, detail: "geçerli" };
  } catch (e) {
    return { ok: false, detail: (e as Error).message };
  }
}

export async function GET(req: Request) {
  if (!localOnly(req)) return Response.json({ error: "Kurulum yalnızca yerelde açıktır." }, { status: 403 });
  const status = Object.fromEntries(KEYS.map((k) => [k, !!process.env[k]]));
  return Response.json({ status });
}

export async function POST(req: Request) {
  if (!localOnly(req)) return Response.json({ error: "Kurulum yalnızca yerelde açıktır." }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as Partial<Record<KeyName, string>>;
  const file = path.join(process.cwd(), ".env.local");
  const current = await fs.readFile(file, "utf8").catch(() => "");
  const lines = current.split("\n");
  const values = {} as Record<KeyName, string>;
  for (const k of KEYS) {
    const incoming = (body[k] ?? "").trim().replace(/^["']|["']$/g, "");
    const existing = (lines.find((l) => l.startsWith(`${k}=`)) ?? "").slice(k.length + 1);
    values[k] = incoming || existing || process.env[k] || "";
  }
  const kept = lines.filter((l) => !KEYS.some((k) => l.startsWith(`${k}=`)) && l.trim() !== "");
  const out = [...KEYS.map((k) => `${k}=${values[k]}`), ...kept].join("\n") + "\n";
  await fs.writeFile(file, out, { mode: 0o600 });
  for (const k of KEYS) process.env[k] = values[k]; // apply immediately in this dev server

  const [scrapedo, wiro, fal] = await Promise.all([
    values.SCRAPEDO_TOKEN ? check("scrapedo", values) : Promise.resolve({ ok: false, detail: "boş" }),
    values.WIRO_API_KEY ? check("wiro", values) : Promise.resolve({ ok: false, detail: "boş" }),
    values.FAL_KEY ? check("fal", values) : Promise.resolve({ ok: false, detail: "boş" }),
  ]);
  return Response.json({ scrapedo, wiro, fal });
}
