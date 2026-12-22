import mongoose from "mongoose";
import { Service } from "../src/models/Service.js";
import { Provider } from "../src/models/Provider.js";
import { Lead } from "../src/models/Lead.js";
import { LeadAssignment } from "../src/models/LeadAssignment.js";
import { ProviderQuota } from "../src/models/ProviderQuota.js";
import { AllocationRule } from "../src/models/AllocationRule.js";
import { Subscription } from "../src/models/Subscription.js";
import { Payment } from "../src/models/Payment.js";
import { PaymentEvent } from "../src/models/PaymentEvent.js";
import { Notification } from "../src/models/Notification.js";

function getCurrentQuotaPeriod() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const period = `${year}-${String(month + 1).padStart(2, "0")}`;
  const periodStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
  return { period, periodStart, periodEnd };
}

async function seed() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined in the environment.");
  }

  await mongoose.connect(mongoUri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    // 1. Explicitly create/sync indexes on all collections
    const models = [
      Service,
      Provider,
      Lead,
      LeadAssignment,
      ProviderQuota,
      AllocationRule,
      Subscription,
      Payment,
      PaymentEvent,
      Notification,
    ];
    for (const model of models) {
      await model.createIndexes();
    }

    // 2. Seed 3 services (idempotent, preserves existing data)
    const serviceDefs = [
      { code: "SERVICE_1", name: "Service 1", description: "Service 1 category" },
      { code: "SERVICE_2", name: "Service 2", description: "Service 2 category" },
      { code: "SERVICE_3", name: "Service 3", description: "Service 3 category" },
    ];

    const serviceMap = {};
    for (const def of serviceDefs) {
      const doc = await Service.findOneAndUpdate(
        { code: def.code },
        { $setOnInsert: { ...def, isActive: true } },
        { upsert: true, new: true }
      );
      serviceMap[def.code] = doc;
    }

    // 3. Seed 8 providers with exact service mappings
    const providerDefs = [
      { code: "PROVIDER_1", name: "Provider 1", services: ["SERVICE_1", "SERVICE_3"] },
      { code: "PROVIDER_2", name: "Provider 2", services: ["SERVICE_1", "SERVICE_3"] },
      { code: "PROVIDER_3", name: "Provider 3", services: ["SERVICE_1", "SERVICE_3"] },
      { code: "PROVIDER_4", name: "Provider 4", services: ["SERVICE_1", "SERVICE_3"] },
      { code: "PROVIDER_5", name: "Provider 5", services: ["SERVICE_2", "SERVICE_3"] },
      { code: "PROVIDER_6", name: "Provider 6", services: ["SERVICE_2", "SERVICE_3"] },
      { code: "PROVIDER_7", name: "Provider 7", services: ["SERVICE_2", "SERVICE_3"] },
      { code: "PROVIDER_8", name: "Provider 8", services: ["SERVICE_2", "SERVICE_3"] },
    ];

    const providerMap = {};
    const { period, periodStart, periodEnd } = getCurrentQuotaPeriod();

    for (const def of providerDefs) {
      const doc = await Provider.findOneAndUpdate(
        { code: def.code },
        {
          $setOnInsert: {
            code: def.code,
            name: def.name,
            services: def.services.map((code) => serviceMap[code]._id),
            isActive: true,
            monthlyQuotaLimit: 10,
          },
        },
        { upsert: true, new: true }
      );
      providerMap[def.code] = doc;

      // Initialize quota for current period only on insert (never resets usedCount)
      await ProviderQuota.updateOne(
        { provider: doc._id, period },
        {
          $setOnInsert: {
            provider: doc._id,
            period,
            limit: 10,
            usedCount: 0,
            periodStart,
            periodEnd,
          },
        },
        { upsert: true }
      );
    }

    // 4. Seed 3 allocation rules only on insert (never resets rotationCursor)
    const ruleDefs = [
      {
        service: serviceMap.SERVICE_1._id,
        mandatoryProviders: [providerMap.PROVIDER_1._id],
        rotatingProviders: [
          providerMap.PROVIDER_2._id,
          providerMap.PROVIDER_3._id,
          providerMap.PROVIDER_4._id,
        ],
        rotatingCount: 2,
      },
      {
        service: serviceMap.SERVICE_2._id,
        mandatoryProviders: [providerMap.PROVIDER_5._id],
        rotatingProviders: [
          providerMap.PROVIDER_6._id,
          providerMap.PROVIDER_7._id,
          providerMap.PROVIDER_8._id,
        ],
        rotatingCount: 2,
      },
      {
        service: serviceMap.SERVICE_3._id,
        mandatoryProviders: [providerMap.PROVIDER_1._id, providerMap.PROVIDER_4._id],
        rotatingProviders: [
          providerMap.PROVIDER_2._id,
          providerMap.PROVIDER_3._id,
          providerMap.PROVIDER_5._id,
          providerMap.PROVIDER_6._id,
          providerMap.PROVIDER_7._id,
          providerMap.PROVIDER_8._id,
        ],
        rotatingCount: 1,
      },
    ];

    for (const rule of ruleDefs) {
      await AllocationRule.updateOne(
        { service: rule.service },
        {
          $setOnInsert: {
            ...rule,
            rotationCursor: 0,
          },
        },
        { upsert: true }
      );
    }

    console.log("Seed completed successfully.");
    console.log(`Database: ${mongoose.connection.name}`);
    console.log(`Quota Period: ${period}`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error("Seed failed:", error?.name || "Error", error?.message || "");
  process.exitCode = 1;
});
