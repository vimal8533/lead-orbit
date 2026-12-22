import crypto from "node:crypto";
import mongoose from "mongoose";
import { Service } from "../src/models/Service.js";
import { Provider } from "../src/models/Provider.js";
import { Lead } from "../src/models/Lead.js";
import { LeadAssignment } from "../src/models/LeadAssignment.js";
import { ProviderQuota } from "../src/models/ProviderQuota.js";
import { AllocationRule } from "../src/models/AllocationRule.js";
import { Payment } from "../src/models/Payment.js";
import { PaymentEvent } from "../src/models/PaymentEvent.js";
import { Subscription } from "../src/models/Subscription.js";
import { Notification } from "../src/models/Notification.js";
function computeWebhookSignature(rawBody, secret) {
  return crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = computeWebhookSignature(rawBody, secret);
  if (signatureHeader.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
}

const TEST_TAG = `ITEST_${Date.now()}`;
const results = [];

function record(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "PASS" : "FAIL"}: ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing");

  await mongoose.connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 10000 });

  const createdLeadIds = [];
  const createdPaymentRefs = [];
  const createdEventIds = [];

  try {
    const services = await Service.find().lean();
    const svc1 = services.find((s) => s.code === "SERVICE_1");
    const svc2 = services.find((s) => s.code === "SERVICE_2");
    const svc3 = services.find((s) => s.code === "SERVICE_3");
    record("1. Services exist (S1, S2, S3)", Boolean(svc1 && svc2 && svc3));

    const rules = await AllocationRule.find().lean();
    const r1 = rules.find((r) => String(r.service) === String(svc1._id));
    const r2 = rules.find((r) => String(r.service) === String(svc2._id));
    const r3 = rules.find((r) => String(r.service) === String(svc3._id));
    record(
      "2. Exact allocation rules (S1: 1+2, S2: 1+2, S3: 2+1)",
      r1?.mandatoryProviders.length === 1 &&
        r1?.rotatingCount === 2 &&
        r2?.mandatoryProviders.length === 1 &&
        r2?.rotatingCount === 2 &&
        r3?.mandatoryProviders.length === 2 &&
        r3?.rotatingCount === 1
    );

    // 3. Unique compound index: duplicate (mobileNumber, service) rejected
    const dupMobile = `999${String(Date.now()).slice(-7)}`;
    const [leadA] = await Lead.create([
      {
        customerName: `${TEST_TAG} A`,
        mobileNumber: dupMobile,
        city: "Pune",
        service: svc1._id,
        description: "Integration test lead for duplicate check.",
      },
    ]);
    createdLeadIds.push(leadA._id);

    let duplicateRejected = false;
    try {
      const [leadDup] = await Lead.create([
        {
          customerName: `${TEST_TAG} Dup`,
          mobileNumber: dupMobile,
          city: "Pune",
          service: svc1._id,
          description: "Should fail due to unique compound index.",
        },
      ]);
      createdLeadIds.push(leadDup._id);
    } catch (err) {
      duplicateRejected = err?.code === 11000;
    }
    record("3. Duplicate (mobileNumber, service) rejected (code 11000)", duplicateRejected);

    // 4. Same mobile number allowed for a DIFFERENT service
    const [leadDiffSvc] = await Lead.create([
      {
        customerName: `${TEST_TAG} S2`,
        mobileNumber: dupMobile,
        city: "Pune",
        service: svc2._id,
        description: "Same mobile, different service should succeed.",
      },
    ]);
    createdLeadIds.push(leadDiffSvc._id);
    record("4. Same mobile allowed for different service", Boolean(leadDiffSvc._id));

    // 5. Concurrent duplicate lead inserts (only 1 succeeds)
    const concMobile = `988${String(Date.now()).slice(-7)}`;
    const concResults = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) =>
        Lead.create({
          customerName: `${TEST_TAG} Conc ${i}`,
          mobileNumber: concMobile,
          city: "Mumbai",
          service: svc1._id,
          description: "Concurrent duplicate insert test.",
        }).then((doc) => {
          createdLeadIds.push(doc._id);
          return doc;
        })
      )
    );
    const fulfilled = concResults.filter((r) => r.status === "fulfilled").length;
    const dupErrors = concResults.filter(
      (r) => r.status === "rejected" && r.reason?.code === 11000
    ).length;
    record(
      "5. Concurrent duplicate inserts (1 succeeded, 9 rejected as 11000)",
      fulfilled === 1 && dupErrors === 9,
      `fulfilled=${fulfilled}, dupErrors=${dupErrors}`
    );

    // 6. Webhook HMAC-SHA256 signature verification
    const rawBody = JSON.stringify({ eventId: "evt_sig_test", status: "succeeded" });
    const secret = process.env.WEBHOOK_SECRET || "";
    const validSig = computeWebhookSignature(rawBody, secret);
    const validOk = Boolean(secret) && verifyWebhookSignature(rawBody, validSig);
    const invalidOk = !verifyWebhookSignature(rawBody, "0".repeat(validSig.length));
    record(
      "6. Webhook HMAC-SHA256 valid accepted & invalid rejected",
      validOk && invalidOk
    );

    // 7. Payment unique reference + Event unique webhookEventId
    const p1 = await Provider.findOne({ code: "PROVIDER_1" });
    const testPayRef = `${TEST_TAG}_PAY`;
    createdPaymentRefs.push(testPayRef);
    await Payment.create({
      provider: p1._id,
      paymentReference: testPayRef,
      amount: 999,
      status: "pending",
    });

    let dupPayRejected = false;
    try {
      await Payment.create({
        provider: p1._id,
        paymentReference: testPayRef,
        amount: 999,
        status: "pending",
      });
    } catch (err) {
      dupPayRejected = err?.code === 11000;
    }
    record("7. Duplicate paymentReference rejected (code 11000)", dupPayRejected);

    const testEvtId = `${TEST_TAG}_EVT`;
    createdEventIds.push(testEvtId);
    await PaymentEvent.create({
      webhookEventId: testEvtId,
      paymentReference: testPayRef,
      processingStatus: "processed",
    });

    let dupEvtRejected = false;
    try {
      await PaymentEvent.create({
        webhookEventId: testEvtId,
        paymentReference: testPayRef,
        processingStatus: "processed",
      });
    } catch (err) {
      dupEvtRejected = err?.code === 11000;
    }
    record("8. Duplicate webhookEventId rejected (code 11000)", dupEvtRejected);

    // 9. Verify no partial quota overflow across all ProviderQuota docs
    const quotas = await ProviderQuota.find().lean();
    const noOverflow = quotas.every((q) => q.usedCount >= 0 && q.usedCount <= q.limit);
    record("9. No ProviderQuota overflow (0 <= usedCount <= limit)", noOverflow);

    // 10. Clean up ONLY our isolated test records
    if (createdLeadIds.length) {
      await Lead.deleteMany({ _id: { $in: createdLeadIds } });
    }
    if (createdPaymentRefs.length) {
      await Payment.deleteMany({ paymentReference: { $in: createdPaymentRefs } });
    }
    if (createdEventIds.length) {
      await PaymentEvent.deleteMany({ webhookEventId: { $in: createdEventIds } });
    }
    record("10. Isolated test records cleaned up", true);
  } finally {
    await mongoose.disconnect();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed, 0 skipped`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("Integration test suite error:", err?.name, err?.message);
  process.exitCode = 1;
});
