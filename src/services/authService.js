/**
 * Submit admin password to POST /api/admin/login.
 *
 * Security note:
 * - Never hardcode admin credentials on the client.
 * - Never store passwords or session tokens in localStorage.
 * - Prepared for server-managed HttpOnly session cookies (credentials: "include").
 * - Does NOT simulate successful authentication.
 */
export async function loginAdmin(password) {
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ password }),
  });

  if (response.status === 404) {
    return {
      ok: false,
      outcome: "unavailable",
      message:
        "Backend integration is pending: POST /api/admin/login is not available yet. No session was created.",
    };
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (response.status === 401) {
    return {
      ok: false,
      outcome: "invalid_credentials",
      message:
        data?.message ||
        "Incorrect password. Please check your operator credentials.",
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      outcome: "rate_limited",
      message:
        data?.message ||
        "Too many login attempts. Please wait a moment and try again.",
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      outcome: "error",
      message:
        data?.message ||
        "Unable to sign in right now. Please try again later.",
    };
  }

  return {
    ok: true,
    outcome: "success",
    message: data?.message || "Admin session verified.",
  };
}

export async function logoutAdmin() {
  const response = await fetch("/api/admin/logout", {
    method: "POST",
    credentials: "include",
  });
  return { ok: response.ok };
}

