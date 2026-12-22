import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeadAssignment",
      required: true,
    },
    channel: {
      type: String,
      enum: ["email"],
      default: "email",
      required: true,
    },
    recipient: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["pending", "sent", "failed"],
      default: "pending",
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastError: {
      type: String,
      default: null,
      trim: true,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    nextRetryAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Unique notification per lead assignment and channel
notificationSchema.index({ assignment: 1, channel: 1 }, { unique: true });
notificationSchema.index({ deliveryStatus: 1, nextRetryAt: 1 });

export const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
