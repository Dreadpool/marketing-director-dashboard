import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { assetSql } from "@/lib/creative-assets/store";
import {
  authConfigured,
  createSession,
  safeNext,
  SESSION_COOKIE,
  SESSION_SECONDS,
  verifyPassword,
} from "@/lib/auth/dashboard";
export async function POST(req: NextRequest) {
  try {
    if (!authConfigured())
      return NextResponse.json(
        { error: "Dashboard sign-in is not configured." },
        { status: 503 },
      );
    const body = await req.json();
    if (typeof body.password !== "string" || body.password.length > 256)
      return NextResponse.json(
        { error: "Enter your dashboard password." },
        { status: 400 },
      );
    const sql = assetSql();
    const ip =
      (process.env.VERCEL ? req.headers.get("x-vercel-forwarded-for") : null) ||
      "local";
    const id = createHash("sha256").update(ip).digest("hex");
    const attempts =
      await sql`insert into dashboard_login_attempts(id,attempts,window_started_at) values(${id},1,now()) on conflict(id) do update set attempts=case when dashboard_login_attempts.window_started_at < now()-interval '15 minutes' then 1 else dashboard_login_attempts.attempts+1 end,window_started_at=case when dashboard_login_attempts.window_started_at < now()-interval '15 minutes' then now() else dashboard_login_attempts.window_started_at end returning attempts`;
    if (attempts[0].attempts > 10)
      return NextResponse.json(
        { error: "Too many attempts. Try again in 15 minutes." },
        { status: 429 },
      );
    if (!verifyPassword(body.password))
      return NextResponse.json(
        { error: "That password is incorrect." },
        { status: 401 },
      );
    await sql`delete from dashboard_login_attempts where id=${id} or window_started_at<now()-interval '1 day'`;
    const response = NextResponse.json({
      next: safeNext(typeof body.next === "string" ? body.next : null),
    });
    response.cookies.set(SESSION_COOKIE, createSession(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_SECONDS,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Sign-in is unavailable. Please try again." },
      { status: 503 },
    );
  }
}
