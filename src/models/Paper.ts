import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const PaperSchema = new Schema(
  {
    examId: {
      type: Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
      unique: true,
      index: true,
    },
    version: { type: Number, default: 1 },
    fileName: { type: String, required: true },
    // PDF stored as binary in MongoDB for demo/prod simplicity
    pdfBuffer: { type: Buffer, required: true },
    checksum: { type: String, required: true },
    generatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    locked: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type PaperDocument = InferSchemaType<typeof PaperSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Paper: Model<PaperDocument> =
  mongoose.models.Paper || mongoose.model<PaperDocument>("Paper", PaperSchema);
