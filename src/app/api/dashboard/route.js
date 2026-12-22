import { NextResponse } from "next/server";
import { getCurrentQuotaPeriod } from "@/lib/leadAllocation";
import { connectToDatabase } from "@/lib/mongodb";
import { Lead } from "@/models/Lead";
import { LeadAssignment } from "@/models/LeadAssignment";
import { Payment } from "@/models/Payment";
import { Provider } from "@/models/Provider";
import { ProviderQuota } from "@/models/ProviderQuota";
import { Service } from "@/models/Service";
import { Subscription } from "@/models/Subscription";

// Ensure referenced Mongoose models are registered on serverless cold starts
void Service;

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const { period } = getCurrentQuotaPeriod();

    const [
      providerDocs,
      quotaDocs,
      subscriptionDocs,
      pendingPayments,
      totalEnquiries,
      allocatedEnquiries,
      pendingEnquiries,
      totalAssignments,
      assignmentDocs,
    ] = await Promise.all([
      Provider.find().populate("services", "name code").sort({ code: 1 }).lean(),
      ProviderQuota.find({ period }).lean(),
      Subscription.find().sort({ createdAt: -1 }).lean(),
      Payment.find({ status: "pending" }).sort({ createdAt: -1 }).lean(),
      Lead.countDocuments(),
      Lead.countDocuments({ allocationStatus: "allocated" }),
      Lead.countDocuments({ allocationStatus: "pending" }),
      LeadAssignment.countDocuments(),
      LeadAssignment.find()
        .populate({
          path: "lead",
          populate: { path: "service", select: "name code" },
        })
        .populate("provider", "name code")
        .sort({ assignedAt: -1 })
        .limit(100)
        .lean(),
    ]);

    const pendingPaymentByProvider = new Map();
    for (const pay of pendingPayments) {
      const key = String(pay.provider);
      if (!pendingPaymentByProvider.has(key)) {
        pendingPaymentByProvider.set(key, pay.paymentReference);
      }
    }

    const quotaByProvider = new Map(
      quotaDocs.map((q) => [String(q.provider), q])
    );

    const latestSubByProvider = new Map();
    for (const sub of subscriptionDocs) {
      const key = String(sub.provider);
      if (!latestSubByProvider.has(key)) {
        latestSubByProvider.set(key, sub);
      }
    }

    let availableQuota = 0;
    const providers = providerDocs.map((p) => {
      const quota = quotaByProvider.get(String(p._id));
      const sub = latestSubByProvider.get(String(p._id));
      const limit = quota?.limit ?? p.monthlyQuotaLimit ?? 10;
      const used = quota?.usedCount ?? 0;
      const remaining = Math.max(0, limit - used);
      availableQuota += remaining;

      return {
        id: String(p._id),
        code: p.code,
        name: p.name,
        services: (p.services || []).map((s) => s.name),
        monthlyQuota: limit,
        receivedCount: used,
        remainingQuota: remaining,
        active: Boolean(p.isActive),
        subscriptionStatus: sub?.status || "none",
        pendingPaymentReference: pendingPaymentByProvider.get(String(p._id)) || null,
      };
    });

    const leads = assignmentDocs
      .filter((a) => a.lead && a.provider)
      .map((a) => ({
        id: String(a._id),
        leadId: String(a.lead._id).slice(-6).toUpperCase(),
        customerName: a.lead.customerName,
        mobile: a.lead.mobileNumber,
        city: a.lead.city,
        service: a.lead.service?.name || "—",
        description: a.lead.description,
        assignedProvider: a.provider.name,
        receivedDate: new Date(a.assignedAt).toISOString().slice(0, 10),
      }));

    return NextResponse.json(
      {
        period,
        metrics: {
          totalEnquiries,
          allocatedEnquiries,
          pendingEnquiries,
          totalAssignments,
          availableQuota,
        },
        providers,
        leads,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/dashboard error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unable to load dashboard data." },
      { status: 500 }
    );
  }
}
