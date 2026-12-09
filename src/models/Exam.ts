import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { EXAM_TYPES } from "@/lib/exam-types";

export const EXAM_STATUSES = [
  "DRAFT",
  "READY",
  "SCHEDULED",
  "DISTRIBUTED",
  "LIVE",
  "CLOSED",
] as const;

export type ExamStatus = (typeof EXAM_STATUSES)[number];

const ExamSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    instructions: { type: String, default: "" },
    examType: {
      type: String,
      enum: EXAM_TYPES,
      default: "QA",
      index: true,
    },
    agencyName: { type: String, default: "VELVISHER Exam Agency", trim: true },
    academicYear: { type: String, default: "", trim: true },
    semester: { type: String, default: "", trim: true },
    session: { type: String, default: "Morning", trim: true },
    examDateLabel: { type: String, default: "", trim: true },
    durationMinutes: { type: Number, required: true, min: 15 },
    totalMarks: { type: Number, required: true, min: 1 },
    scheduledAt: { type: Date, default: null, index: true },
    releaseAt: { type: Date, default: null, index: true },
    closesAt: { type: Date, default: null },
    status: {
      type: String,
      enum: EXAM_STATUSES,
      default: "DRAFT",
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    centerIds: [{ type: Schema.Types.ObjectId, ref: "Center" }],
    rawQuestionText: { type: String, default: "" },
    paperId: { type: Schema.Types.ObjectId, ref: "Paper", default: null },
  },
  { timestamps: true }
);

export type ExamDocument = InferSchemaType<typeof ExamSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Exam: Model<ExamDocument> =
  mongoose.models.Exam || mongoose.model<ExamDocument>("Exam", ExamSchema);
