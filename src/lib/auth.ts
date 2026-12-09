import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "mfd_admin";
const SESSION_HOURS = 12;

export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "om@akshata007";
export const USING_DEFAULT_PASSWORD = !process.env.ADMIN_PASSWORD;

function secret() {
  return process.env.AUTH_SECRET || `mfd:${ADMIN_PASSWORD}:v1`;
}

function sign(value: string) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function verifyPassword(input: string) {
  return safeEqual(crypto.createHash("sha256").update(input).digest("hex"), crypto.createHash("sha256").update(ADMIN_PASSWORD).digest("hex"));
}

export function createToken() {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  return `${expires}.${sign(String(expires))}`;
}

export function tokenValid(token: string | undefined | null) {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(expires));
}

export async function startSession() {
  const store = await cookies();
  store.set(COOKIE_NAME, createToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdmin() {
  const store = await cookies();
  return tokenValid(store.get(COOKIE_NAME)?.value);
}

export async function requireAdmin() {
  if (!(await isAdmin())) {
    throw new Error("UNAUTHORISED: the diary can only be edited by its keeper.");
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
