import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";
import { createSession, SESSION_COOKIE } from "./lib/auth/dashboard";
afterEach(() => vi.unstubAllEnvs());
const origin = "https://dashboard.test";
describe("dashboard access", () => {
  it("protects pages, metadata, and media, including direct URLs", () => {
    vi.stubEnv("DASHBOARD_PASSWORD_HASH", "hash");
    vi.stubEnv("DASHBOARD_SESSION_SECRET", "secret");
    expect(
      proxy(new NextRequest(origin + "/workflows/creative-assets")).status,
    ).toBe(307);
    expect(proxy(new NextRequest(origin + "/api/creative-assets")).status).toBe(
      401,
    );
    expect(
      proxy(new NextRequest(origin + "/api/creative-assets/file/thumbnail"))
        .status,
    ).toBe(401);
  });
  it("rejects cross-origin writes even with a valid session", () => {
    vi.stubEnv("DASHBOARD_PASSWORD_HASH", "hash");
    vi.stubEnv("DASHBOARD_SESSION_SECRET", "secret");
    const cookie = `${SESSION_COOKIE}=${createSession()}`;
    expect(
      proxy(
        new NextRequest(origin + "/api/creative-assets/status", {
          method: "PATCH",
          headers: { cookie, origin: "https://evil.test" },
        }),
      ).status,
    ).toBe(403);
    expect(
      proxy(
        new NextRequest(origin + "/api/creative-assets/status", {
          method: "PATCH",
          headers: { cookie, origin },
        }),
      ).status,
    ).toBe(200);
  });
  it("keeps customer interview links public but not dashboard interview management", () => {
    expect(
      proxy(new NextRequest(origin + "/interview/customer-token")).status,
    ).toBe(200);
    expect(
      proxy(
        new NextRequest(origin + "/api/interview/customer-token/message", {
          method: "POST",
        }),
      ).status,
    ).toBe(200);
    expect(
      proxy(new NextRequest(origin + "/workflows/customer-interviews")).status,
    ).toBe(307);
  });
  it("only bypasses the session for an explicitly configured machine token", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(
      proxy(
        new NextRequest(origin + "/api/cron/poll-meta-outcomes", {
          headers: { authorization: "Bearer undefined" },
        }),
      ).status,
    ).not.toBe(200);
    vi.stubEnv("CRON_SECRET", "cron");
    expect(
      proxy(
        new NextRequest(origin + "/api/cron/poll-meta-outcomes", {
          headers: { authorization: "Bearer cron" },
        }),
      ).status,
    ).toBe(200);
  });
});
