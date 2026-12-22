import crypto from "node:crypto";
import mongoose from "mongoose";
import { getCurrentQuotaPeriod } from "@/lib/leadAllocation";
import { connectToDatabase } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { PaymentEvent } from "@/models/PaymentEvent";
import { Provider } from "@/models/Provider";
import { ProviderQuota } from "@/models/ProviderQuota";
import { Subscription } from "@/models/Subscription";

export function computeWebhookSignature(rawBody, secret) {
  return crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
}

export function verifyWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || !signatureHeader || typeof signatureHeader !== "string") {
    return false;
  }

  const expectedHex = computeWebhookSignature(rawBody, secret);
  const provided = signatureHeader.trim();

  if (provided.length !== expectedHex.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(provided, "utf8"),
      Buffer.from(expectedHex, "utf8")
    );
  } catch {
    return false;
  }
}

/**
 * Process a verified payment webhook payload idempotently inside a MongoDB transaction.
 * - Prevents duplicate processing by both webhookEventId AND paymentReference.
 * - Failed payments never activate subscriptions or reset quotas.
 * - Successful payments activate the provider + subscription and reset usedCount to 0
 *   for the current quota period (preserving historical LeadAssignment records).
 */
export async function processPaymentWebhook(payload) {
  await connectToDatabase();

  const webhookEventId = String(payload?.eventId || "").trim();
  const paymentReference = String(payload?.paymentReference || "").trim();
  const eventStatus = String(payload?.status || "").trim().toLowerCase();

  if (!webhookEventId || !paymentReference || !eventStatus) {
    return {
      ok: false,
      httpStatus: 400,
      status: "invalid_payload",
      message: "eventId, paymentReference, and status are required.",
    };
  }

  // Idempotency check 1: duplicate webhookEventId
  const existingEvent = await PaymentEvent.findOne({ webhookEventId });
  if (existingEvent) {
    await PaymentEvent.updateOne(
      { _id: existingEvent._id },
      {
        $push: {
          eventHistory: {
            status: "ignored_duplicate",
            note: "Duplicate webhookEventId ignored.",
            at: new Date(),
          },
        },
      }
    );
    return {
      ok: true,
      httpStatus: 200,
      status: "duplicate_event",
      message: `Duplicate webhook event (${webhookEventId}) ignored.`,
    };
  }

  const session = await mongoose.startSession();
  try {
    let outcome = null;

    await session.withTransaction(async () => {
      const payment = await Payment.findOne({ paymentReference }).session(session);
      if (!payment) {
        outcome = {
          ok: false,
          httpStatus: 404,
          status: "payment_not_found",
          message: `Payment ${paymentReference} not found.`,
        };
        return;
      }

      if (payload?.expectedProviderId && String(payment.provider) !== String(payload.expectedProviderId)) {
        outcome = {
          ok: false,
          httpStatus: 400,
          status: "provider_mismatch",
          message: `Payment ${paymentReference} does not belong to the selected provider.`,
        };
        return;
      }

      // Idempotency check 2: payment already succeeded (even with a different eventId)
      if (payment.status === "succeeded" && eventStatus === "succeeded") {
        await PaymentEvent.create(
          [
            {
              webhookEventId,
              paymentReference,
              processingStatus: "ignored_duplicate",
              eventHistory: [
                {
                  status: "ignored_duplicate",
                  note: "Payment already marked succeeded; quota not reset again.",
                  at: new Date(),
                },
              ],
            },
          ],
          { session }
        );
        outcome = {
          ok: true,
          httpStatus: 200,
          status: "duplicate_payment",
          message: `Payment ${paymentReference} already processed; quota not reset again.`,
        };
        return;
      }

      if (eventStatus === "failed") {
        payment.status = "failed";
        await payment.save({ session });
        await PaymentEvent.create(
          [
            {
              webhookEventId,
              paymentReference,
              processingStatus: "processed",
              eventHistory: [
                {
                  status: "processed",
                  note: "Payment failed; subscription and quota unchanged.",
                  at: new Date(),
                },
              ],
            },
          ],
          { session }
        );
        outcome = {
          ok: true,
          httpStatus: 200,
          status: "payment_failed",
          message: `Payment ${paymentReference} recorded as failed. Quota and subscription unchanged.`,
        };
        return;
      }

      if (eventStatus !== "succeeded") {
        outcome = {
          ok: false,
          httpStatus: 400,
          status: "unsupported_status",
          message: `Unsupported payment status: ${eventStatus}`,
        };
        return;
      }

      // Verified successful payment -> activate provider, subscription & renew quota
      payment.status = "succeeded";
      await payment.save({ session });

      await Provider.updateOne(
        { _id: payment.provider },
        { $set: { isActive: true } },
        { session }
      );

      const { period, periodStart, periodEnd } = getCurrentQuotaPeriod();
      await Subscription.create(
        [
          {
            provider: payment.provider,
            status: "active",
            validFrom: periodStart,
            validUntil: periodEnd,
          },
        ],
        { session }
      );

      await ProviderQuota.findOneAndUpdate(
        { provider: payment.provider, period },
        {
          $set: { limit: 10, usedCount: 0, periodStart, periodEnd },
        },
        { upsert: true, session }
      );

      await PaymentEvent.create(
        [
          {
            webhookEventId,
            paymentReference,
            processingStatus: "processed",
            eventHistory: [
              {
                status: "processed",
                note: "Subscription activated and current-period quota renewed to 10.",
                at: new Date(),
              },
            ],
          },
        ],
        { session }
      );

      outcome = {
        ok: true,
        httpStatus: 200,
        status: "payment_succeeded",
        message: `Payment ${paymentReference} verified. Subscription activated and quota renewed to 10 for ${period}.`,
      };
    });

    return outcome;
  } catch (error) {
    if (error?.code === 11000) {
      return {
        ok: true,
        httpStatus: 200,
        status: "duplicate_event",
        message: `Duplicate webhook event (${webhookEventId}) ignored.`,
      };
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
