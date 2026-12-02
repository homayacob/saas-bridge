import { newKit, runAgent } from "@/lib/agent";
import { saveKit } from "@/lib/store";
import { userFromRequest } from "@/lib/auth";
import { clientIp, limit, tooMany } from "@/lib/ratelimit";
import type { Kit, RunEvent } from "@/lib/types";

export const maxDuration = 300;

const WINDOW_MS = 10 * 60 * 1000;
const PER_BROWSER = 3;
const globalRuns: number[] = []; // per-instance hourly cap (simple)

function validUrl(raw: unknown): URL | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw.trim());
    if (!/^https?:$/.test(u.protocol)) return null;
    if (!u.hostname.includes(".") || /^(localhost|127\.|10\.|192\.168\.|0\.)/.test(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

function readRuns(req: Request): number[] {
  const m = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)hz_runs=([^;]+)/);
  if (!m) return [];
  try {
    return (JSON.parse(decodeURIComponent(m[1])) as number[]).filter((t) => typeof t === "number");
  } catch {
    return [];
  }
}

export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  if (raw.length > 10_000) return Response.json({ error: "İstek çok büyük." }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as { url?: string; name?: string }; } catch { return {} as { url?: string; name?: string }; } })();
  if (typeof body.url === "string" && body.url.length > 2000) return Response.json({ error: "Link çok uzun." }, { status: 400 });
  const url = validUrl(body.url);
  if (!url) return Response.json({ error: "Geçerli bir ürün linki girin (https://…)" }, { status: 400 });
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) || undefined : undefined;

  // Rate limit: per browser cookie + global hourly cap; team bypass token for the stage.
  const now = Date.now();
  const team = req.headers.get("x-team-token");
  const bypass = !!team && !!process.env.TEAM_BYPASS_TOKEN && team === process.env.TEAM_BYPASS_TOKEN;
  const user = await userFromRequest(req);
  const maxRuns = user ? 10 : PER_BROWSER;
  const runs = readRuns(req).filter((t) => now - t < WINDOW_MS);
  if (!bypass) {
    const ipWait = limit(`run:${clientIp(req)}`, 6, WINDOW_MS);
    if (ipWait) return tooMany(ipWait, "Bu ağdan 10 dakikada en fazla 6 kit oluşturulabilir.");
    if (runs.length >= maxRuns) {
      const retryAfterSec = Math.ceil((WINDOW_MS - (now - Math.min(...runs))) / 1000);
      return Response.json({ error: user ? "Hesabınızla 10 dakikada 10 kit sınırına ulaştınız." : "Bu tarayıcıdan 10 dakikada 3 kit sınırına ulaştınız. Ücretsiz hesapla 10 kite çıkar.", retryAfterSec }, { status: 429, headers: { "Retry-After": String(retryAfterSec) } });
    }
    while (globalRuns.length && now - globalRuns[0] > 3600_000) globalRuns.shift();
    const cap = Number(process.env.GLOBAL_HOURLY_CAP || 60);
    if (globalRuns.length >= cap) {
      return Response.json({ error: "Saatlik toplam kullanım sınırına ulaşıldı. Lütfen biraz sonra tekrar deneyin.", retryAfterSec: 600 }, { status: 429 });
    }
  }
  globalRuns.push(now);
  runs.push(now);

  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const kit: Kit = newKit(id, url.toString(), name);
  if (user) kit.ownerId = user.id;
  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (e: RunEvent) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
        } catch {
          closed = true;
        }
      };
      try {
        await runAgent(kit, (k) => send({ type: "kit", kit: k }), (k) => saveKit(k));
      } catch (e) {
        kit.status = "error";
        kit.error = (e as Error).message;
        kit.log.push({ t: Date.now() - now, msg: kit.error, level: "warn" });
      }
      try {
        await saveKit(kit);
      } catch (e) {
        kit.warnings.push(`Kit kaydedilemedi: ${(e as Error).message}`);
      }
      send({ type: "kit", kit });
      closed = true;
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "Set-Cookie": `hz_runs=${encodeURIComponent(JSON.stringify(runs))}; Path=/; Max-Age=600; SameSite=Lax; HttpOnly`,
    },
  });
}
