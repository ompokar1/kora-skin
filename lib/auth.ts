import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import type { PublicUser, User } from "./types";

const SESSION_COOKIE = "kora_session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.VERCEL) {
    throw new Error(
      "SESSION_SECRET is missing. Set a long random string in Vercel Environment Variables."
    );
  }
  return "kora-skin-local-dev-secret-change-in-production";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function sign(payload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export function createSessionToken(user: Pick<User, "id" | "role">): string {
  const data = Buffer.from(
    JSON.stringify({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    })
  ).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function verifySessionToken(
  token: string | undefined
): { userId: string; role: "customer" | "admin" } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, signature] = parts;
  const expected = sign(data);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed?.userId || !parsed?.exp || parsed.exp < Date.now()) return null;
    return { userId: parsed.userId, role: parsed.role };
  } catch {
    return null;
  }
}

export async function getSession() {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(user: Pick<User, "id" | "role">) {
  const jar = await cookies();
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto") === "https" || Boolean(process.env.VERCEL);
  const token = createSessionToken(user);
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export function toPublicUser(user: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = user;
  return rest;
}

export function createOrderViewToken(orderId: string, orderNumber: string): string {
  return sign(`order:${orderId}:${orderNumber.toUpperCase()}`);
}

export function verifyOrderViewToken(
  token: string | null | undefined,
  orderId: string,
  orderNumber: string
): boolean {
  if (!token) return false;
  const expected = createOrderViewToken(orderId, orderNumber);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
