/**
 * Submit a customer enquiry to POST /api/leads.
 *
 * Note: The backend API route (/api/leads) is not implemented yet.
 * This helper does NOT simulate database success — it sends a real request
 * and returns a normalized status object for the UI to display.
 */
export async function submitLeadEnquiry(payload) {
  const response = await fetch("/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (response.status === 409 || data?.status === "duplicate") {
    return {
      outcome: "duplicate",
      data,
      message:
        data?.message ||
        "An enquiry matching this mobile number and service already exists.",
    };
  }

  if (response.ok && data?.status === "pending") {
    return {
      outcome: "pending",
      data,
      message:
        data?.message ||
        "Your enquiry has been queued and is pending provider allocation.",
    };
  }

  if (response.ok) {
    return {
      outcome: "success",
      data,
      message: data?.message || "Your enquiry has been submitted.",
    };
  }

  if (response.status === 404) {
    return {
      outcome: "error",
      data: null,
      message:
        "Backend integration is pending: POST /api/leads is not available yet. No enquiry was saved.",
    };
  }

  return {
    outcome: "error",
    data,
    message:
      data?.message ||
      "Unable to submit your enquiry right now. Please try again later.",
  };
}
