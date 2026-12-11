import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_PATH, isAdminEmail } from "./admin";

/**
 * Stateless email one-time-code login for the listings admin. No database:
 * the server signs short-lived cookies with ADMIN_SESSION_SECRET.
 *  - challenge cookie: who asked for a code, when it expires, and an HMAC of
 *    the code (the code itself is only ever in the email);
 *  - session cookie: who is signed in, and until when.
 */
const CHALLENGE_COOKIE = "ra_admin_challenge";
const SESSION_COOKIE = "ra_admin_session";
const CHALLENGE_TTL = 10 * 60; // seconds
const SESSION_TTL = 7 * 24 * 60 * 60;
export const CODE_LENGTH = 8;

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-admin-secret-change-me";
  throw new Error("ADMIN_SESSION_SECRET is not set (use a random string of 32+ characters).");
}

export const isAuthConfigured = () =>
  process.env.NODE_ENV !== "production" || Boolean(process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16);

const mac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function sign(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body)}`;
}

function unsign<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sig, mac(body))) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

const now = () => Math.floor(Date.now() / 1000);
const codeMac = (email: string, code: string, exp: number) => mac(`code:${email}:${code}:${exp}`);

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: ADMIN_PATH,
  maxAge,
});

/** Creates a code for an allowed email and remembers it in a signed cookie. Returns the code. */
export async function startChallenge(email: string): Promise<string> {
  const code = String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
  const exp = now() + CHALLENGE_TTL;
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, sign({ e: email, x: exp, h: codeMac(email, code, exp) }), cookieOptions(CHALLENGE_TTL));
  return code;
}

/** Sets a decoy challenge so non-admin addresses get the same response as admins. */
export async function startDecoyChallenge(email: string) {
  const exp = now() + CHALLENGE_TTL;
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, sign({ e: email, x: exp, h: mac(`decoy:${Math.random()}`) }), cookieOptions(CHALLENGE_TTL));
}

export async function challengeEmail(): Promise<string | null> {
  const jar = await cookies();
  const c = unsign<{ e: string; x: number }>(jar.get(CHALLENGE_COOKIE)?.value);
  return c && c.x > now() ? c.e : null;
}

/** Checks a submitted code; on success starts the session and clears the challenge. */
export async function completeChallenge(code: string): Promise<boolean> {
  const jar = await cookies();
  const c = unsign<{ e: string; x: number; h: string }>(jar.get(CHALLENGE_COOKIE)?.value);
  if (!c || c.x <= now() || !isAdminEmail(c.e)) return false;
  if (!/^\d+$/.test(code) || code.length !== CODE_LENGTH || !safeEqual(c.h, codeMac(c.e, code, c.x))) return false;
  jar.delete({ name: CHALLENGE_COOKIE, path: ADMIN_PATH });
  jar.set(SESSION_COOKIE, sign({ e: c.e, x: now() + SESSION_TTL }), cookieOptions(SESSION_TTL));
  return true;
}

export async function endSession() {
  const jar = await cookies();
  jar.delete({ name: SESSION_COOKIE, path: ADMIN_PATH });
  jar.delete({ name: CHALLENGE_COOKIE, path: ADMIN_PATH });
}

/** The signed-in admin's email, or null. */
export async function getAdminEmail(): Promise<string | null> {
  if (!isAuthConfigured()) return null;
  const jar = await cookies();
  const s = unsign<{ e: string; x: number }>(jar.get(SESSION_COOKIE)?.value);
  return s && s.x > now() && isAdminEmail(s.e) ? s.e : null;
}

export async function requireAdmin(): Promise<string> {
  const email = await getAdminEmail();
  if (!email) throw new Error("Not authorized");
  return email;
}
