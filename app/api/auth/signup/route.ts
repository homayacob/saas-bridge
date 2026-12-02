import { sessionCookie, signup, validate } from "@/lib/auth";

export async function POST(req: Request) {
  const { username, password } = (await req.json().catch(() => ({}))) as { username?: string; password?: string };
  const err = validate(username, password);
  if (err) return Response.json({ error: err }, { status: 400 });
  try {
    const user = await signup(username!, password!);
    return Response.json({ user }, { headers: { "Set-Cookie": sessionCookie(user.id) } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
