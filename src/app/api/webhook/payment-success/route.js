import { NextResponse } from "next/server";
import {
  processPaymentWebhook,
  verifyWebhookSignature,
} from "@/lib/paymentWebhook";

export async function POST(request) {
  try {
    if (!process.env.WEBHOOK_SECRET) {
      return NextResponse.json(
        { message: "Webhook signing secret is not configured on the server." },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature") || "";

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { message: "Invalid or missing webhook signature." },
        { status: 401 }
      );
    }

    let payload = null;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON webhook payload." },
        { status: 400 }
      );
    }

    const result = await processPaymentWebhook(payload);
    return NextResponse.json(
      { status: result.status, message: result.message },
      { status: result.httpStatus }
    );
  } catch (error) {
    console.error("POST /api/webhook/payment-success error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unexpected server error processing webhook." },
      { status: 500 }
    );
  }
}
