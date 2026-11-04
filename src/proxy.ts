import { NextRequest, NextResponse } from "next/server";
import {
  authConfigured,
  SESSION_COOKIE,
  validSession,
} from "@/lib/auth/dashboard";

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Customer-facing interview links already authorize using their unguessable token.
  if (
    /^\/interview\/[^/]+$/.test(path) ||
    /^\/api\/interview\/[^/]+\/message$/.test(path)
  )
    return NextResponse.next();
  // Machine entry points retain their own existing authorization checks.
  const cron = process.env.CRON_SECRET;
  const agent = process.env.MD_DASHBOARD_API_KEY;
  if (
    path.startsWith("/api/cron/") &&
    cron &&
    req.headers.get("authorization") === `Bearer ${cron}`
  )
    return NextResponse.next();
  if (
    path.startsWith("/api/interviews/") &&
    agent &&
    req.headers.get("authorization") === `Bearer ${agent}`
  )
    return NextResponse.next();
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    if (req.headers.get("origin") !== req.nextUrl.origin)
      return NextResponse.json(
        { error: "Request must come from this dashboard." },
        { status: 403 },
      );
  }
  if (path === "/login" || path === "/api/auth/login")
    return NextResponse.next();
  if (validSession(req.cookies.get(SESSION_COOKIE)?.value))
    return NextResponse.next();
  if (path.startsWith("/api/"))
    return NextResponse.json(
      {
        error: authConfigured()
          ? "Sign in to continue."
          : "Dashboard sign-in is not configured.",
      },
      { status: authConfigured() ? 401 : 503 },
    );
  const url = new URL("/login", req.url);
  url.searchParams.set("next", path + req.nextUrl.search);
  return NextResponse.redirect(url);
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
