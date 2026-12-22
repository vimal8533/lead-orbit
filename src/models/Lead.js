import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    mobileNumber: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    allocationStatus: {
      type: String,
      enum: ["pending", "allocated", "failed"],
      default: "pending",
    },
    pendingReason: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate enquiries for the same normalized mobile number and service
leadSchema.index({ mobileNumber: 1, service: 1 }, { unique: true });
leadSchema.index({ allocationStatus: 1, createdAt: -1 });
leadSchema.index({ service: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });

export const Lead = mongoose.models.Lead || mongoose.model("Lead", leadSchema);
