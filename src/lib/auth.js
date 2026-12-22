import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE_NAME = "leadorbit_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

function getSessionSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}

export async function signAdminSession() {
  const key = getSessionSecretKey();
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key);
}

export async function verifyAdminSession(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    if (payload?.role !== "admin") return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

/**
 * Basic same-origin check for state-changing admin endpoints (CSRF mitigation).
 * Allows requests with no Origin header (e.g. same-origin curl/server tests).
 */
export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Reusable server-side guard for future protected admin API routes.
 */
export async function requireAdminApi(request) {
  if (request && request.method !== "GET" && request.method !== "HEAD") {
    if (!isSameOriginRequest(request)) {
      return {
        authorized: false,
        status: 403,
        message: "Cross-origin request rejected.",
      };
    }
  }

  const session = await getAdminSession();
  if (!session) {
    return {
      authorized: false,
      status: 401,
      message: "Unauthorized. Please sign in as admin.",
    };
  }

  return { authorized: true, session };
}
