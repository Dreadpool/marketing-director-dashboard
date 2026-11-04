import { afterEach, describe, expect, it, vi } from "vitest";
import { scryptSync } from "node:crypto";
import {
  createSession,
  validSession,
  verifyPassword,
  safeNext,
} from "./dashboard";
afterEach(() => vi.unstubAllEnvs());
function configure() {
  vi.stubEnv(
    "DASHBOARD_PASSWORD_HASH",
    "test-salt:" +
      scryptSync("fixture-password", "test-salt", 64).toString("hex"),
  );
  vi.stubEnv("DASHBOARD_SESSION_SECRET", "test-signing-secret");
}
describe("dashboard session boundary", () => {
  it("fails closed without configuration", () => {
    vi.stubEnv("DASHBOARD_PASSWORD_HASH", "");
    expect(validSession("123.fake")).toBe(false);
    expect(() => createSession()).toThrow();
  });
  it("accepts exact password and rejects mismatches", () => {
    configure();
    expect(verifyPassword("fixture-password")).toBe(true);
    expect(verifyPassword("fixture-password.")).toBe(false);
  });
  it("rejects tampering, expiry, and sessions issued before password rotation", () => {
    configure();
    const now = 1700000000000;
    const session = createSession(now);
    expect(validSession(session, now + 1000)).toBe(true);
    expect(validSession(session + "x", now)).toBe(false);
    expect(validSession(session, now + 8 * 86400000)).toBe(false);
    vi.stubEnv("DASHBOARD_PASSWORD_HASH", "rotated");
    expect(validSession(session, now)).toBe(false);
  });
  it("does not redirect sign-in to another origin", () => {
    expect(safeNext("https://evil.test")).toBe("/workflows/creative-assets");
    expect(safeNext("/\t/evil.test")).toBe("/workflows/creative-assets");
    expect(safeNext("/\n/evil.test")).toBe("/workflows/creative-assets");
    expect(safeNext("//evil.test")).toBe("/workflows/creative-assets");
    expect(safeNext("/\\evil.test")).toBe("/workflows/creative-assets");
    expect(safeNext("/workflows/creative-assets")).toBe(
      "/workflows/creative-assets",
    );
  });
});
