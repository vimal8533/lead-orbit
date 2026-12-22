import { NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  isSameOriginRequest,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "Cross-origin logout request rejected." },
      { status: 403 }
    );
  }

  const response = NextResponse.json(
    { ok: true, message: "Signed out." },
    { status: 200 }
  );
  response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
  return response;
}
