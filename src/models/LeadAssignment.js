import mongoose from "mongoose";

const leadAssignmentSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    quotaPeriod: {
      type: String,
      required: true,
      trim: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent assigning the same lead to the same provider more than once
leadAssignmentSchema.index({ lead: 1, provider: 1 }, { unique: true });
leadAssignmentSchema.index({ provider: 1, assignedAt: -1 });
leadAssignmentSchema.index({ quotaPeriod: 1 });

export const LeadAssignment =
  mongoose.models.LeadAssignment ||
  mongoose.model("LeadAssignment", leadAssignmentSchema);
