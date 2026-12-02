// Minimal accounts: username + password (no email → no personal data), scrypt hashes, HMAC-signed session cookie.
import "server-only";
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";

export interface User {
  id: string;
  username: string;
  createdAt: string;
}
interface StoredUser extends User {
  salt: string;
  hash: string;
}

const FILE = path.join(process.cwd(), ".users", "users.json");
export const SESSION_COOKIE = "hz_session";
const SECRET = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET ayarlı değil");
  return s;
};

async function readAll(): Promise<StoredUser[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as StoredUser[];
  } catch {
    return [];
  }
}
async function writeAll(users: StoredUser[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(users), { mode: 0o600 });
}

const hashPw = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString("hex");
const pub = (u: StoredUser): User => ({ id: u.id, username: u.username, createdAt: u.createdAt });

export function validate(username: unknown, password: unknown): string | null {
  if (typeof username !== "string" || !/^[A-Za-z0-9_.-]{3,24}$/.test(username)) return "Kullanıcı adı 3–24 karakter olmalı (harf, rakam, _ . -).";
  if (typeof password !== "string" || password.length < 8 || password.length > 128) return "Şifre en az 8 karakter olmalı.";
  return null;
}

export async function signup(username: string, password: string): Promise<User> {
  const users = await readAll();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) throw new Error("Bu kullanıcı adı alınmış.");
  const salt = randomBytes(16).toString("hex");
  const u: StoredUser = { id: randomUUID().replace(/-/g, "").slice(0, 16), username, createdAt: new Date().toISOString(), salt, hash: hashPw(password, salt) };
  users.push(u);
  await writeAll(users);
  return pub(u);
}

export async function login(username: string, password: string): Promise<User | null> {
  const u = (await readAll()).find((x) => x.username.toLowerCase() === username.toLowerCase());
  if (!u) return null;
  const a = Buffer.from(hashPw(password, u.salt), "hex");
  const b = Buffer.from(u.hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b) ? pub(u) : null;
}

const sign = (id: string) => createHmac("sha256", SECRET()).update(id).digest("hex").slice(0, 32);
export const sessionValue = (id: string) => `${id}.${sign(id)}`;
const secureFlag = (req?: Request) => (req?.headers.get("x-forwarded-proto") === "https" ? "; Secure" : "");
export const sessionCookie = (id: string, req?: Request) => `${SESSION_COOKIE}=${sessionValue(id)}; Path=/; Max-Age=2592000; SameSite=Lax; HttpOnly${secureFlag(req)}`;
export const clearCookie = () => `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly`;

async function userFromValue(v: string | undefined): Promise<User | null> {
  if (!v) return null;
  if (!process.env.SESSION_SECRET) return null;
  const [id, sig] = v.split(".");
  if (!id || !sig) return null;
  const good = sign(id);
  if (sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const u = (await readAll()).find((x) => x.id === id);
  return u ? pub(u) : null;
}

/** For server components / pages. */
export async function getSessionUser(): Promise<User | null> {
  const c = await cookies();
  return userFromValue(c.get(SESSION_COOKIE)?.value);
}

/** For route handlers that only have the Request. */
export async function userFromRequest(req: Request): Promise<User | null> {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return userFromValue(m?.[1]);
}
