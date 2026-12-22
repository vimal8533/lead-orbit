/**
 * Fetch dashboard metrics, provider quotas, and leads from GET /api/dashboard.
 *
 * Note: The backend API route (/api/dashboard) is not implemented yet.
 * This helper does NOT fabricate operational metrics or live quota values.
 */
export async function fetchDashboardData(signal) {
  const response = await fetch("/api/dashboard", {
    method: "GET",
    cache: "no-store",
    signal,
  });

  if (response.status === 404) {
    return {
      ok: false,
      pendingBackend: true,
      data: null,
      message:
        "Backend integration is pending: GET /api/dashboard is not available yet. Operational metrics and live quota values are not fabricated.",
    };
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    return {
      ok: false,
      pendingBackend: false,
      data: null,
      message:
        data?.message ||
        "Unable to load dashboard data right now. Please try again shortly.",
    };
  }

  return {
    ok: true,
    pendingBackend: false,
    data,
    message: null,
  };
}

/**
 * Request a subscription checkout/renewal via POST /api/subscribe.
 *
 * Never activates providers or resets quotas from the frontend.
 * Actual activation and quota resets are handled by a verified payment webhook.
 */
export async function requestProviderSubscription(providerId) {
  const response = await fetch("/api/subscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ providerId }),
  });

  if (response.status === 404) {
    return {
      ok: false,
      message:
        "Backend integration is pending: POST /api/subscribe is not available yet. Provider status was not changed.",
    };
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    return {
      ok: false,
      message:
        data?.message ||
        "Unable to start subscription request. Provider status was not changed.",
    };
  }

  return {
    ok: true,
    data,
    message:
      data?.message ||
      "Subscription request initiated. Activation occurs after verified webhook confirmation.",
  };
}
