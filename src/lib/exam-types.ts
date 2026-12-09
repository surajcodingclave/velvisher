export const EXAM_TYPES = ["MCQ", "QA"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  MCQ: "MCQ (Multiple choice)",
  QA: "Question & answer",
};

export function resolveExamType(value: unknown): ExamType {
  return value === "MCQ" ? "MCQ" : "QA";
}

export function questionsPath(examId: string, examType: unknown) {
  return resolveExamType(examType) === "MCQ"
    ? `/agency/exams/${examId}/mcq-questions`
    : `/agency/exams/${examId}/qa-questions`;
}

export function normalizeTypeForExam(
  examType: ExamType,
  type: string,
  options: string[]
): { type: string; options: string[] } {
  if (examType === "MCQ") {
    if (options.length >= 2) return { type: "MCQ", options };
    if (type === "TRUE_FALSE") return { type: "TRUE_FALSE", options: ["True", "False"] };
    return { type: "MCQ", options: ["Option A", "Option B", "Option C", "Option D"] };
  }
  if (type === "MCQ" || type === "TRUE_FALSE") {
    return { type: options.length ? "SHORT" : "LONG", options: [] };
  }
  if (["SHORT", "LONG", "FILL"].includes(type)) {
    return { type, options: [] };
  }
  return { type: "SHORT", options: [] };
}