import mongoose from "mongoose";
import { Service } from "../src/models/Service.js";
import { Provider } from "../src/models/Provider.js";
import { Lead } from "../src/models/Lead.js";
import { LeadAssignment } from "../src/models/LeadAssignment.js";
import { ProviderQuota } from "../src/models/ProviderQuota.js";
import { AllocationRule } from "../src/models/AllocationRule.js";
import { Payment } from "../src/models/Payment.js";
import { PaymentEvent } from "../src/models/PaymentEvent.js";
import { Notification } from "../src/models/Notification.js";

function hasUniqueIndex(indexes, expectedKeys) {
  return indexes.some((idx) => {
    if (!idx.unique) return false;
    const keys = Object.keys(idx.key || {});
    if (keys.length !== expectedKeys.length) return false;
    return expectedKeys.every((k) => k in idx.key);
  });
}

async function verify() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined in the environment.");
  }

  await mongoose.connect(mongoUri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const dbName = mongoose.connection.name;
    const serviceCount = await Service.countDocuments();
    const providerCount = await Provider.countDocuments();
    const ruleCount = await AllocationRule.countDocuments();
    const quotaCount = await ProviderQuota.countDocuments();

    const providers = await Provider.find().populate("services", "code").sort({ code: 1 });
    const mappingOk = providers.every((p) => {
      const codes = p.services.map((s) => s.code).sort().join(",");
      const num = Number(p.code.replace("PROVIDER_", ""));
      if (num >= 1 && num <= 4) return codes === "SERVICE_1,SERVICE_3" && p.monthlyQuotaLimit === 10;
      if (num >= 5 && num <= 8) return codes === "SERVICE_2,SERVICE_3" && p.monthlyQuotaLimit === 10;
      return false;
    });

    const checks = [
      ["Database is leadorbit", dbName === "leadorbit"],
      ["Exactly 3 services", serviceCount === 3],
      ["Exactly 8 providers", providerCount === 8],
      ["Provider-service mapping & quota limit 10", mappingOk],
      ["Exactly 3 allocation rules", ruleCount === 3],
      ["At least 8 provider quotas", quotaCount >= 8],
      ["Unique index Service.code", hasUniqueIndex(await Service.collection.indexes(), ["code"])],
      ["Unique index Provider.code", hasUniqueIndex(await Provider.collection.indexes(), ["code"])],
      ["Unique index Lead(mobileNumber, service)", hasUniqueIndex(await Lead.collection.indexes(), ["mobileNumber", "service"])],
      ["Unique index LeadAssignment(lead, provider)", hasUniqueIndex(await LeadAssignment.collection.indexes(), ["lead", "provider"])],
      ["Unique index ProviderQuota(provider, period)", hasUniqueIndex(await ProviderQuota.collection.indexes(), ["provider", "period"])],
      ["Unique index AllocationRule.service", hasUniqueIndex(await AllocationRule.collection.indexes(), ["service"])],
      ["Unique index Payment.paymentReference", hasUniqueIndex(await Payment.collection.indexes(), ["paymentReference"])],
      ["Unique index PaymentEvent.webhookEventId", hasUniqueIndex(await PaymentEvent.collection.indexes(), ["webhookEventId"])],
      ["Unique index Notification(assignment, channel)", hasUniqueIndex(await Notification.collection.indexes(), ["assignment", "channel"])],
    ];

    // Verify MongoDB transaction support
    let transactionsSupported = false;
    const session = await mongoose.startSession();
    try {
      session.startTransaction();
      await Service.findOne({}, { _id: 1 }).session(session);
      await session.abortTransaction();
      transactionsSupported = true;
    } catch {
      transactionsSupported = false;
    } finally {
      await session.endSession();
    }
    checks.push(["MongoDB transactions supported", transactionsSupported]);

    let allPassed = true;
    for (const [label, passed] of checks) {
      console.log(`${passed ? "PASS" : "FAIL"}: ${label}`);
      if (!passed) allPassed = false;
    }

    if (!allPassed) {
      process.exitCode = 1;
    }
  } finally {
    await mongoose.disconnect();
  }
}

verify().catch((error) => {
  console.error("Verify failed:", error?.name || "Error", error?.message || "");
  process.exitCode = 1;
});
