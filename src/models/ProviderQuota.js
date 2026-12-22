import mongoose from "mongoose";

const providerQuotaSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    period: {
      type: String,
      required: true,
      trim: true,
    },
    limit: {
      type: Number,
      required: true,
      default: 10,
      min: 0,
    },
    usedCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// Unique quota document per provider and billing/quota period (e.g. "2026-12")
providerQuotaSchema.index({ provider: 1, period: 1 }, { unique: true });

export const ProviderQuota =
  mongoose.models.ProviderQuota ||
  mongoose.model("ProviderQuota", providerQuotaSchema);
