import { NextResponse } from "next/server";
import { createAndAllocateLead } from "@/lib/leadAllocation";
import { connectToDatabase } from "@/lib/mongodb";
import { Service } from "@/models/Service";

function normalizeMobile(raw) {
  return String(raw || "").replace(/\D/g, "");
}

export async function POST(request) {
  try {
    let body = null;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const customerName = String(body?.name || body?.customerName || "").trim();
    const mobileNumber = normalizeMobile(body?.mobile || body?.mobileNumber);
    const city = String(body?.city || "").trim();
    const serviceInput = String(body?.service || "").trim();
    const description = String(body?.description || "").trim();

    if (!customerName) {
      return NextResponse.json(
        { message: "Customer name is required." },
        { status: 400 }
      );
    }
    if (!/^\d{10}$/.test(mobileNumber)) {
      return NextResponse.json(
        { message: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
    if (!city) {
      return NextResponse.json({ message: "City is required." }, { status: 400 });
    }
    if (!serviceInput) {
      return NextResponse.json(
        { message: "Service type is required." },
        { status: 400 }
      );
    }
    if (description.length < 10) {
      return NextResponse.json(
        { message: "Description must be at least 10 characters." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const serviceDoc = await Service.findOne({
      $or: [
        { name: serviceInput },
        { code: serviceInput.toUpperCase().replace(/\s+/g, "_") },
      ],
      isActive: true,
    });

    if (!serviceDoc) {
      return NextResponse.json(
        { message: "Selected service is unavailable or invalid." },
        { status: 400 }
      );
    }

    const result = await createAndAllocateLead({
      customerName,
      mobileNumber,
      city,
      serviceId: serviceDoc._id,
      description,
    });

    if (result.status === "allocated") {
      return NextResponse.json(
        {
          status: "allocated",
          leadId: String(result.lead._id),
          providerName: result.assignedProviders.join(", "),
          assignedProviders: result.assignedProviders,
          message: `Enquiry allocated to ${result.assignedProviders.length} eligible providers.`,
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        status: "pending",
        leadId: String(result.lead._id),
        reason: result.reason,
        message: `Enquiry saved and queued for allocation. ${result.reason}`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        {
          status: "duplicate",
          message:
            "An enquiry for this mobile number and service already exists.",
        },
        { status: 409 }
      );
    }

    console.error("POST /api/leads error:", error?.name || "Error", error?.message || "");
    return NextResponse.json(
      { message: "Unexpected server error while submitting enquiry." },
      { status: 500 }
    );
  }
}
