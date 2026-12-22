import mongoose from "mongoose";
import { AllocationRule } from "@/models/AllocationRule";
import { Lead } from "@/models/Lead";
import { LeadAssignment } from "@/models/LeadAssignment";
import { Notification } from "@/models/Notification";
import { Provider } from "@/models/Provider";
import { ProviderQuota } from "@/models/ProviderQuota";

const MAX_TXN_RETRIES = 6;

export function getCurrentQuotaPeriod(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const period = `${year}-${String(month + 1).padStart(2, "0")}`;
  const periodStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
  return { period, periodStart, periodEnd };
}

function isRetryableTransactionError(error) {
  if (!error) return false;
  if (typeof error.hasErrorLabel === "function") {
    if (
      error.hasErrorLabel("TransientTransactionError") ||
      error.hasErrorLabel("UnknownTransactionCommitResult")
    ) {
      return true;
    }
  }
  return error.code === 112; // WriteConflict
}

async function ensureQuotaDocs(providerDocs, periodInfo, session) {
  for (const provider of providerDocs) {
    await ProviderQuota.updateOne(
      { provider: provider._id, period: periodInfo.period },
      {
        $setOnInsert: {
          provider: provider._id,
          period: periodInfo.period,
          limit: provider.monthlyQuotaLimit ?? 10,
          usedCount: 0,
          periodStart: periodInfo.periodStart,
          periodEnd: periodInfo.periodEnd,
        },
      },
      { upsert: true, session }
    );
  }
}

/**
 * Attempt to allocate a lead inside the given Mongoose session.
 * All-or-nothing: if 3 distinct eligible providers (mandatory + rotating)
 * cannot be reserved, NO LeadAssignment or quota increments are committed.
 */
async function attemptAllocationInSession(leadDoc, session) {
  const periodInfo = getCurrentQuotaPeriod();

  // Serialize competing allocations for this service by touching the AllocationRule doc
  const rule = await AllocationRule.findOneAndUpdate(
    { service: leadDoc.service },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after" }
  );

  if (!rule) {
    return {
      allocated: false,
      reason: "No allocation rule configured for this service.",
      providers: [],
    };
  }

  const allRuleProviderIds = [
    ...rule.mandatoryProviders,
    ...rule.rotatingProviders,
  ];
  const providerDocs = await Provider.find({
    _id: { $in: allRuleProviderIds },
  }).session(session);

  const providerById = new Map(
    providerDocs.map((p) => [String(p._id), p])
  );

  await ensureQuotaDocs(providerDocs, periodInfo, session);

  const quotaDocs = await ProviderQuota.find({
    provider: { $in: allRuleProviderIds },
    period: periodInfo.period,
  }).session(session);

  const quotaByProviderId = new Map(
    quotaDocs.map((q) => [String(q.provider), q])
  );

  // 1. Validate ALL mandatory providers are active and have remaining quota
  const selectedMandatory = [];
  for (const id of rule.mandatoryProviders) {
    const key = String(id);
    const provider = providerById.get(key);
    const quota = quotaByProviderId.get(key);
    if (!provider || !provider.isActive) {
      return {
        allocated: false,
        reason: `Mandatory provider ${provider?.name || key} is inactive or unavailable.`,
        providers: [],
      };
    }
    if (!quota || quota.usedCount >= quota.limit) {
      return {
        allocated: false,
        reason: `Mandatory provider ${provider.name} has reached its monthly quota.`,
        providers: [],
      };
    }
    selectedMandatory.push(provider);
  }

  // 2. Select rotatingCount distinct eligible rotating providers starting at rotationCursor
  const rotatingIds = rule.rotatingProviders;
  const rotatingLen = rotatingIds.length;
  const startCursor = rotatingLen > 0 ? rule.rotationCursor % rotatingLen : 0;

  const selectedRotating = [];
  const selectedIds = new Set(selectedMandatory.map((p) => String(p._id)));
  let nextCursor = startCursor;

  for (let offset = 0; offset < rotatingLen; offset += 1) {
    if (selectedRotating.length >= rule.rotatingCount) break;
    const idx = (startCursor + offset) % rotatingLen;
    const key = String(rotatingIds[idx]);
    if (selectedIds.has(key)) continue;

    const provider = providerById.get(key);
    const quota = quotaByProviderId.get(key);
    if (provider && provider.isActive && quota && quota.usedCount < quota.limit) {
      selectedRotating.push(provider);
      selectedIds.add(key);
      nextCursor = (idx + 1) % rotatingLen;
    }
  }

  if (selectedRotating.length < rule.rotatingCount) {
    return {
      allocated: false,
      reason: `Insufficient eligible rotating providers (needed ${rule.rotatingCount}, found ${selectedRotating.length}).`,
      providers: [],
    };
  }

  const finalProviders = [...selectedMandatory, ...selectedRotating];

  // 3. Atomically increment quota for each selected provider (conditional update)
  for (const provider of finalProviders) {
    const updatedQuota = await ProviderQuota.findOneAndUpdate(
      {
        provider: provider._id,
        period: periodInfo.period,
        $expr: { $lt: ["$usedCount", "$limit"] },
      },
      { $inc: { usedCount: 1 } },
      { session, returnDocument: "after" }
    );

    if (!updatedQuota) {
      throw Object.assign(
        new Error(`Quota conflict for ${provider.name}`),
        { code: 112 }
      );
    }
  }

  // 4. Advance persistent rotation cursor
  await AllocationRule.updateOne(
    { _id: rule._id },
    { $set: { rotationCursor: nextCursor } },
    { session }
  );

  // 5. Create LeadAssignment and pending email Notification records
  for (const provider of finalProviders) {
    const [assignment] = await LeadAssignment.create(
      [
        {
          lead: leadDoc._id,
          provider: provider._id,
          quotaPeriod: periodInfo.period,
          assignedAt: new Date(),
        },
      ],
      { session }
    );

    await Notification.create(
      [
        {
          assignment: assignment._id,
          channel: "email",
          recipient: `${provider.code.toLowerCase()}@leadorbit.local`,
          deliveryStatus: "pending",
          attemptCount: 0,
        },
      ],
      { session }
    );
  }

  return {
    allocated: true,
    reason: null,
    providers: finalProviders,
  };
}

/**
 * Create a new Lead and allocate it atomically inside a MongoDB transaction
 * with bounded retries on transient write conflicts.
 */
export async function createAndAllocateLead({
  customerName,
  mobileNumber,
  city,
  serviceId,
  description,
}) {
  for (let attempt = 1; attempt <= MAX_TXN_RETRIES; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      let result = null;
      await session.withTransaction(async () => {
        const [lead] = await Lead.create(
          [
            {
              customerName,
              mobileNumber,
              city,
              service: serviceId,
              description,
              allocationStatus: "pending",
              pendingReason: null,
            },
          ],
          { session }
        );

        const allocation = await attemptAllocationInSession(lead, session);
        if (allocation.allocated) {
          lead.allocationStatus = "allocated";
          lead.pendingReason = null;
          await lead.save({ session });
          result = {
            status: "allocated",
            lead,
            assignedProviders: allocation.providers.map((p) => p.name),
          };
        } else {
          lead.allocationStatus = "pending";
          lead.pendingReason = allocation.reason;
          await lead.save({ session });
          result = {
            status: "pending",
            lead,
            reason: allocation.reason,
            assignedProviders: [],
          };
        }
      });

      return result;
    } catch (error) {
      if (error?.code === 11000) {
        throw error; // Duplicate (mobileNumber, service) — do not retry
      }
      if (attempt < MAX_TXN_RETRIES && isRetryableTransactionError(error)) {
        await new Promise((r) => setTimeout(r, 40 * attempt));
        continue;
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }
}

/**
 * Reusable retry helper for pending leads (for future POST /api/allocations/retry).
 */
export async function retryPendingAllocations() {
  const pendingLeads = await Lead.find({ allocationStatus: "pending" }).sort({
    createdAt: 1,
  });

  const summary = { checked: pendingLeads.length, allocated: 0, stillPending: 0 };

  for (const pendingLead of pendingLeads) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const fresh = await Lead.findOne({
          _id: pendingLead._id,
          allocationStatus: "pending",
        }).session(session);
        if (!fresh) return;

        const allocation = await attemptAllocationInSession(fresh, session);
        if (allocation.allocated) {
          fresh.allocationStatus = "allocated";
          fresh.pendingReason = null;
          await fresh.save({ session });
          summary.allocated += 1;
        } else {
          fresh.pendingReason = allocation.reason;
          await fresh.save({ session });
          summary.stillPending += 1;
        }
      });
    } finally {
      await session.endSession();
    }
  }

  return summary;
}
