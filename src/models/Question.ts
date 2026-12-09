import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const QUESTION_TYPES = [
  "MCQ",
  "SHORT",
  "LONG",
  "TRUE_FALSE",
  "FILL",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

const QuestionSchema = new Schema(
  {
    examId: {
      type: Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
      index: true,
    },
    order: { type: Number, required: true },
    type: {
      type: String,
      enum: QUESTION_TYPES,
      required: true,
      default: "SHORT",
    },
    text: { type: String, required: true, trim: true },
    options: [{ type: String }],
    marks: { type: Number, required: true, min: 0.5 },
    answerKey: { type: String, default: "" },
  },
  { timestamps: true }
);

QuestionSchema.index({ examId: 1, order: 1 }, { unique: true });

export type QuestionDocument = InferSchemaType<typeof QuestionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Question: Model<QuestionDocument> =
  mongoose.models.Question ||
  mongoose.model<QuestionDocument>("Question", QuestionSchema);
