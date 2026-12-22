import mongoose from "mongoose";

const providerSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    services: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
        required: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    monthlyQuotaLimit: {
      type: Number,
      required: true,
      default: 10,
      min: 0,
    },
  },
  { timestamps: true }
);

providerSchema.index({ isActive: 1, services: 1 });

export const Provider =
  mongoose.models.Provider || mongoose.model("Provider", providerSchema);
