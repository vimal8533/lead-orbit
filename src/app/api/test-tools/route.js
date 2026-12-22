import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createAndAllocateLead } from "@/lib/leadAllocation";
import { connectToDatabase } from "@/lib/mongodb";
import {
  computeWebhookSignature,
  processPaymentWebhook,
  verifyWebhookSignature,
} from "@/lib/paymentWebhook";
import { Payment } from "@/models/Payment";
import { Provider } from "@/models/Provider";
import { Service } from "@/models/Service";

export async function POST(request) {
  try {
    const auth = await requireAdminApi(request);
    if (!auth.authorized) {
      return NextResponse.json({ message: auth.message }, { status: auth.status });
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

    await connectToDatabase();

    if (body?.type === "generate_leads") {
      const count = Math.min(20, Math.max(1, Number(body?.count || 1)));
      const serviceInput = String(body?.service || "Service 1").trim();
      const serviceDoc = await Service.findOne({
        $or: [
          { name: serviceInput },
          { code: serviceInput.toUpperCase().replace(/\s+/g, "_") },
        ],
      });

      if (!serviceDoc) {
        return NextResponse.json(
          { message: `Service "${serviceInput}" not found.` },
          { status: 404 }
        );
      }

      const seedPrefix = Date.now().toString().slice(-6);
      const tasks = Array.from({ length: count }, (_, idx) => {
        const mobileNumber = `9${seedPrefix}${String(idx).padStart(3, "0")}`;
        return createAndAllocateLead({
          customerName: `Test Customer ${idx + 1}`,
          mobileNumber,
          city: "Bengaluru",
          serviceId: serviceDoc._id,
          description: `Automated concurrency test lead #${idx + 1} for ${serviceDoc.name}.`,
        })
          .then((res) => ({ status: res.status, leadId: String(res.lead._id) }))
          .catch((err) => ({
            status: err?.code === 11000 ? "duplicate" : "error",
            error: err?.message || "Allocation failed",
          }));
      });

      const results = await Promise.all(tasks);
      const counts = results.reduce(
        (acc, r) => {
          acc[r.status] = (acc[r.status] || 0) + 1;
          return acc;
        },
        { allocated: 0, pending: 0, duplicate: 0, error: 0 }
      );

      return NextResponse.json(
        {
          ok: true,
          counts,
          message: `Dispatched ${count} lead(s) for ${serviceDoc.name}: ${counts.allocated} allocated, ${counts.pending} pending, ${counts.duplicate} duplicate, ${counts.error} failed.`,
        },
        { status: 200 }
      );
    }

    if (body?.type === "payment_webhook") {
      const action = String(body?.action || "");
      const providerKey = String(body?.providerId || "provider-1").trim();
      const normalizedCode = providerKey.toUpperCase().replace(/-/g, "_");
      const provider = await Provider.findOne({
        $or: [{ code: normalizedCode }, { name: providerKey }],
      });

      if (!provider) {
        return NextResponse.json(
          { message: "Selected provider not found." },
          { status: 404 }
        );
      }

      let paymentReference = String(body?.paymentReference || "").trim();
      if (!paymentReference) {
        paymentReference = `TEST-PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        await Payment.create({
          provider: provider._id,
          paymentReference,
          amount: 999,
          status: "pending",
        });
      }

      if (action === "invalid_signature") {
        const rawBody = JSON.stringify({
          eventId: `evt_invalid_${Date.now()}`,
          paymentReference,
          status: "succeeded",
        });
        const verified = verifyWebhookSignature(rawBody, "invalid-signature-hex");
        return NextResponse.json(
          {
            ok: !verified,
            message: verified
              ? "Unexpected: invalid signature was accepted."
              : "Invalid webhook signature rejected (401) as expected.",
          },
          { status: 200 }
        );
      }

      const eventStatus =
        action === "payment_failed" ? "failed" : "succeeded";
      const eventId =
        action === "duplicate_webhook"
          ? `evt_dup_${paymentReference}`
          : `evt_${crypto.randomBytes(5).toString("hex")}`;

      const payload = {
        eventId,
        paymentReference,
        status: eventStatus,
        expectedProviderId: String(provider._id),
      };
      const rawBody = JSON.stringify(payload);
      const secret = process.env.WEBHOOK_SECRET;

      if (secret) {
        const sig = computeWebhookSignature(rawBody, secret);
        if (!verifyWebhookSignature(rawBody, sig)) {
          return NextResponse.json(
            { message: "Webhook signature verification failed." },
            { status: 500 }
          );
        }
      }

      if (action === "duplicate_webhook") {
        await processPaymentWebhook(payload);
      }

      const outcome = await processPaymentWebhook(payload);
      return NextResponse.json(
        {
          ok: outcome.ok,
          status: outcome.status,
          paymentReference,
          message: outcome.message,
        },
        { status: outcome.httpStatus }
      );
    }

    return NextResponse.json(
      { message: "Unsupported test tool action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/test-tools error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unexpected server error running test tool." },
      { status: 500 }
    );
  }
}
