import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Provider } from "@/models/Provider";

const DEFAULT_SUBSCRIPTION_AMOUNT = 999;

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

    const providerKey = String(body?.providerId || "").trim();
    if (!providerKey) {
      return NextResponse.json(
        { message: "providerId is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Support Mongo ObjectId, provider code ("PROVIDER_1"), or UI slug ("provider-1")
    const normalizedCode = providerKey.toUpperCase().replace(/-/g, "_");
    const isObjectId = /^[a-f\d]{24}$/i.test(providerKey);

    const provider = await Provider.findOne(
      isObjectId
        ? { _id: providerKey }
        : { $or: [{ code: normalizedCode }, { name: providerKey }] }
    );

    if (!provider) {
      return NextResponse.json(
        { message: "Provider not found." },
        { status: 404 }
      );
    }

    // Reuse an existing pending payment to prevent accidental duplicate creation
    const existingPending = await Payment.findOne({
      provider: provider._id,
      status: "pending",
    }).sort({ createdAt: -1 });

    if (existingPending) {
      return NextResponse.json(
        {
          status: "pending",
          paymentReference: existingPending.paymentReference,
          amount: existingPending.amount,
          provider: provider.name,
          message:
            "A pending subscription payment already exists. Activation occurs after verified webhook confirmation.",
        },
        { status: 200 }
      );
    }

    const paymentReference = `PAY-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

    const payment = await Payment.create({
      provider: provider._id,
      paymentReference,
      amount: DEFAULT_SUBSCRIPTION_AMOUNT,
      status: "pending",
    });

    return NextResponse.json(
      {
        status: "pending",
        paymentReference: payment.paymentReference,
        amount: payment.amount,
        provider: provider.name,
        message:
          "Pending subscription payment created. Provider status and quota remain unchanged until verified webhook confirmation.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/subscribe error:", error?.name || "Error");
    return NextResponse.json(
      { message: "Unable to create subscription payment request." },
      { status: 500 }
    );
  }
}
