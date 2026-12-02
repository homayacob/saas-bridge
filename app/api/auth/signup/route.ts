import { sessionCookie, signup, validate } from "@/lib/auth";
import { clientIp, limit, tooMany } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  if (raw.length > 10_000) return Response.json({ error: "İstek çok büyük." }, { status: 413 });
  const { username, password } = (() => { try { return JSON.parse(raw); } catch { return {}; } })() as { username?: string; password?: string };
  const wait = limit(`signup:${clientIp(req)}`, 3, 3_600_000);
  if (wait) return tooMany(wait, "Bu ağdan saatte en fazla 3 hesap açılabilir.");
  const err = validate(username, password);
  if (err) return Response.json({ error: err }, { status: 400 });
  try {
    const user = await signup(username!, password!);
    return Response.json({ user }, { headers: { "Set-Cookie": sessionCookie(user.id, req) } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
