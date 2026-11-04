import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
export const SESSION_COOKIE = "md_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export function authConfigured() {
  return (
    !!process.env.DASHBOARD_PASSWORD_HASH &&
    !!process.env.DASHBOARD_SESSION_SECRET
  );
}
function equal(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function signature(payload: string) {
  return createHmac("sha256", process.env.DASHBOARD_SESSION_SECRET!)
    .update(`${process.env.DASHBOARD_PASSWORD_HASH}:${payload}`)
    .digest("base64url");
}
export function createSession(now = Date.now()) {
  if (!authConfigured())
    throw new Error("Dashboard sign-in is not configured.");
  const expiry = String(Math.floor(now / 1000) + SESSION_SECONDS);
  return `${expiry}.${signature(expiry)}`;
}
export function validSession(value: string | undefined, now = Date.now()) {
  if (!value || !authConfigured()) return false;
  const [expiry, mac, ...extra] = value.split(".");
  return (
    !extra.length &&
    /^\d+$/.test(expiry) &&
    Number(expiry) > now / 1000 &&
    Number(expiry) <= now / 1000 + SESSION_SECONDS &&
    !!mac &&
    equal(mac, signature(expiry))
  );
}
export function verifyPassword(password: string) {
  const hash = process.env.DASHBOARD_PASSWORD_HASH;
  if (!hash || password.length > 256) return false;
  const [salt, digest] = hash.split(":");
  if (!salt || !digest) return false;
  return equal(scryptSync(password, salt, 64).toString("hex"), digest);
}
export function safeNext(next: string | null) {
  return next?.startsWith("/") &&
    !next.startsWith("//") &&
    !next.includes("\\") &&
    !/[\u0000-\u0020\u007f]/.test(next)
    ? next
    : "/workflows/creative-assets";
}
