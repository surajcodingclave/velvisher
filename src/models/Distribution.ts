import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const DISTRIBUTION_STATUSES = [
  "PENDING",
  "QUEUED",
  "RELEASED",
  "DOWNLOADED",
  "FAILED",
] as const;

export type DistributionStatus = (typeof DISTRIBUTION_STATUSES)[number];

const DistributionSchema = new Schema(
  {
    examId: {
      type: Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
      index: true,
    },
    centerId: {
      type: Schema.Types.ObjectId,
      ref: "Center",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: DISTRIBUTION_STATUSES,
      default: "PENDING",
      index: true,
    },
    releaseAt: { type: Date, required: true, index: true },
    releasedAt: { type: Date, default: null },
    downloadedAt: { type: Date, default: null },
    downloadTokenHash: { type: String, default: null },
    failReason: { type: String, default: null },
  },
  { timestamps: true }
);

DistributionSchema.index({ examId: 1, centerId: 1 }, { unique: true });

export type DistributionDocument = InferSchemaType<
  typeof DistributionSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const Distribution: Model<DistributionDocument> =
  mongoose.models.Distribution ||
  mongoose.model<DistributionDocument>("Distribution", DistributionSchema);
