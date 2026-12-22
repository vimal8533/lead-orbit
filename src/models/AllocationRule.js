import mongoose from "mongoose";

const allocationRuleSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      unique: true,
    },
    mandatoryProviders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Provider",
        required: true,
      },
    ],
    rotatingProviders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Provider",
        required: true,
      },
    ],
    rotatingCount: {
      type: Number,
      required: true,
      min: 0,
    },
    rotationCursor: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

export const AllocationRule =
  mongoose.models.AllocationRule ||
  mongoose.model("AllocationRule", allocationRuleSchema);
