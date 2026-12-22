import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { retryPendingAllocations } from "@/lib/leadAllocation";
import { connectToDatabase } from "@/lib/mongodb";

export async function POST(request) {
  try {
    const auth = await requireAdminApi(request);
    if (!auth.authorized) {
      return NextResponse.json({ message: auth.message }, { status: auth.status });
    }

    await connectToDatabase();
    const summary = await retryPendingAllocations();

    return NextResponse.json(
      {
        ok: true,
        summary,
        message: `Checked ${summary.checked} pending leads: ${summary.allocated} allocated, ${summary.stillPending} still pending.`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/allocations/retry error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unable to retry pending allocations." },
      { status: 500 }
    );
  }
}
