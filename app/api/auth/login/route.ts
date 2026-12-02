import { login, sessionCookie } from "@/lib/auth";
import { clientIp, limit, tooMany } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  if (raw.length > 10_000) return Response.json({ error: "İstek çok büyük." }, { status: 413 });
  const { username, password } = (() => { try { return JSON.parse(raw); } catch { return {}; } })() as { username?: string; password?: string };
  const ip = clientIp(req);
  const wait = limit(`login:${ip}`, 8, 600_000) || (typeof username === "string" ? limit(`login-user:${username.toLowerCase()}`, 8, 600_000) : 0);
  if (wait) return tooMany(wait, "Çok fazla giriş denemesi. 10 dakika sonra tekrar deneyin.");
  if (typeof username !== "string" || typeof password !== "string") return Response.json({ error: "Kullanıcı adı ve şifre gerekli." }, { status: 400 });
  const user = await login(username, password);
  if (!user) return Response.json({ error: "Kullanıcı adı veya şifre hatalı." }, { status: 401 });
  return Response.json({ user }, { headers: { "Set-Cookie": sessionCookie(user.id, req) } });
}
