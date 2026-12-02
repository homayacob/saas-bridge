import { login, sessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { username, password } = (await req.json().catch(() => ({}))) as { username?: string; password?: string };
  if (typeof username !== "string" || typeof password !== "string") return Response.json({ error: "Kullanıcı adı ve şifre gerekli." }, { status: 400 });
  const user = await login(username, password);
  if (!user) return Response.json({ error: "Kullanıcı adı veya şifre hatalı." }, { status: 401 });
  return Response.json({ user }, { headers: { "Set-Cookie": sessionCookie(user.id) } });
}
