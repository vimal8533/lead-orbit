import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  isSameOriginRequest,
  SESSION_COOKIE_NAME,
  signAdminSession,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  getClientIp,
  recordFailedLogin,
} from "@/lib/rateLimit";

export async function POST(request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "Cross-origin login request rejected." },
        { status: 403 }
      );
    }

    const adminHash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminHash) {
      return NextResponse.json(
        {
          message:
            "Server authentication is not configured yet. Set ADMIN_PASSWORD_HASH and SESSION_SECRET in .env.",
        },
        { status: 500 }
      );
    }

    let body = null;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const password = typeof body?.password === "string" ? body.password : "";
    if (!password.trim()) {
      return NextResponse.json(
        { message: "Admin password is required." },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request);
    const rateLimitKey = `admin-login:${clientIp}`;
    const rateStatus = await checkLoginRateLimit(rateLimitKey);

    if (!rateStatus.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts. Please try again later." },
        { status: 429 }
      );
    }

    const isMatch = await bcrypt.compare(password, adminHash);
    if (!isMatch) {
      await recordFailedLogin(rateLimitKey);
      return NextResponse.json(
        { message: "Incorrect password. Please check your operator credentials." },
        { status: 401 }
      );
    }

    await clearLoginAttempts(rateLimitKey);

    const token = await signAdminSession();
    const response = NextResponse.json(
      { ok: true, message: "Admin session verified." },
      { status: 200 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return response;
  } catch (error) {
    console.error("Admin login error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unexpected server error while signing in." },
      { status: 500 }
    );
  }
}
