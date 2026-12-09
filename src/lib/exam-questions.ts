import type { ExtractedQuestion } from "@/lib/ai/extract-questions";
import type { ExamDocument } from "@/models/Exam";
import { Question } from "@/models/Question";
import type { HydratedDocument } from "mongoose";

export async function saveExtractedQuestions(
  exam: HydratedDocument<ExamDocument>,
  extracted: ExtractedQuestion[],
  rawText: string
) {
  await Question.deleteMany({ examId: exam._id });
  await Question.insertMany(
    extracted.map((q) => ({
      ...q,
      examId: exam._id,
    }))
  );

  exam.rawQuestionText = rawText;
  exam.status = exam.status === "DRAFT" ? "READY" : exam.status;
  exam.totalMarks = extracted.reduce((sum, q) => sum + q.marks, 0);
  if (extracted.some((q) => q.type === "MCQ")) {
    exam.set("examType", "MCQ");
    exam.markModified("examType");
  }
  await exam.save();

  return exam.totalMarks;
}

export function questionsToRawText(
  questions: {
    order: number;
    text: string;
    options?: string[];
    marks: number;
  }[]
) {
  return questions
    .map((q) => {
      const opts = (q.options || [])
        .filter((o) => o.trim())
        .map((o, i) => `${String.fromCharCode(97 + i)}) ${o.trim()}`)
        .join("\n");
      return `Q${q.order}. ${q.text.trim()} [${q.marks} marks]${opts ? `\n${opts}` : ""}`;
    })
    .join("\n\n");
}