import mongoose from "mongoose";

const eventHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["received", "processed", "ignored_duplicate", "failed"],
      required: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const paymentEventSchema = new mongoose.Schema(
  {
    webhookEventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    paymentReference: {
      type: String,
      required: true,
      trim: true,
    },
    processingStatus: {
      type: String,
      enum: ["received", "processed", "ignored_duplicate", "failed"],
      default: "received",
    },
    eventHistory: {
      type: [eventHistoryEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

paymentEventSchema.index({ paymentReference: 1 });

export const PaymentEvent =
  mongoose.models.PaymentEvent ||
  mongoose.model("PaymentEvent", paymentEventSchema);
