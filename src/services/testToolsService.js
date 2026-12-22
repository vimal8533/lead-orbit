/**
 * API integration layer for the LeadOrbit Testing Panel.
 *
 * Security note: All testing endpoints require server-side admin authentication.
 * Never expose webhook signing secrets in client code.
 * These helpers do NOT fabricate successful backend responses.
 */

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (response.status === 404) {
    return {
      ok: false,
      status: response.status,
      data: null,
      message: `Backend integration is pending: POST ${url} is not available yet.`,
    };
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
    message:
      data?.message ||
      (response.ok
        ? `Request to ${url} completed.`
        : `Request to ${url} failed with HTTP ${response.status}.`),
  };
}

export async function runLeadGenerationTest({ count, service }) {
  return postJson("/api/test-tools", {
    type: "generate_leads",
    count,
    service,
  });
}

export async function runPaymentWebhookTest({ action, providerId, paymentReference }) {
  return postJson("/api/test-tools", {
    type: "payment_webhook",
    action,
    providerId,
    paymentReference: paymentReference || undefined,
  });
}

export async function retryPendingAllocations() {
  return postJson("/api/allocations/retry", {});
}

export async function retryFailedNotifications() {
  return postJson("/api/notifications/retry", {});
}
