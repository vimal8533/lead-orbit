import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { retryEmailNotifications } from "@/lib/emailService";

export async function POST(request) {
  try {
    const auth = await requireAdminApi(request);
    if (!auth.authorized) {
      return NextResponse.json({ message: auth.message }, { status: auth.status });
    }

    const summary = await retryEmailNotifications();
    const hasFailure = !summary.smtpConfigured || (summary.failed > 0 && summary.sent === 0);
    return NextResponse.json(
      {
        ok: !hasFailure,
        summary,
        message: summary.smtpConfigured
          ? `Checked ${summary.checked} notifications: ${summary.sent} sent, ${summary.failed} failed.`
          : `SMTP not configured. Checked ${summary.checked} notifications (${summary.failed} marked failed).`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/notifications/retry error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unable to retry notifications." },
      { status: 500 }
    );
  }
}
