import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { saveExtractedQuestions } from "@/lib/exam-questions";
import { EXAM_TYPES, type ExamType } from "@/lib/exam-types";
import { isAllowedQuestionFile, parseQuestionUpload } from "@/lib/import/parse-question-file";
import { Exam } from "@/models/Exam";
import { writeAudit } from "@/lib/security/audit";

const MAX_BYTES = 5 * 1024 * 1024;

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const limited = applyRateLimit(
    `import:${req.headers.get("x-forwarded-for") || "local"}`,
    8
  );
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return jsonError("Upload a Word (.docx) or Excel (.xlsx, .xls, .csv) file");
  }

  if (!isAllowedQuestionFile(file.name)) {
    return jsonError("Supported files: .docx, .xlsx, .xls, .csv");
  }

  if (file.size > MAX_BYTES) {
    return jsonError("File must be 5 MB or smaller");
  }

  const defaultMarks = Number(formData.get("defaultMarks") || 2);
  if (Number.isNaN(defaultMarks) || defaultMarks < 0.5 || defaultMarks > 100) {
    return jsonError("Invalid default marks");
  }

  await connectDB();
  const exam = await Exam.findById(id);
  if (!exam) return jsonError("Exam not found", 404);

  if (
    session.user.role !== "ADMIN" &&
    exam.createdBy.toString() !== session.user.id
  ) {
    return jsonError("Forbidden", 403);
  }

  const examType = (EXAM_TYPES as readonly string[]).includes(exam.examType || "QA")
    ? (exam.examType as ExamType)
    : "QA";

  let parsed;
  try {
    parsed = await parseQuestionUpload(file, examType, defaultMarks);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not parse file";
    return jsonError(message);
  }

  if (!parsed.questions.length) {
    return jsonError("No questions found in the file. Check the template format.");
  }

  const totalMarks = await saveExtractedQuestions(
    exam,
    parsed.questions,
    parsed.rawText
  );

  await writeAudit({
    actorId: session.user.id,
    action: "QUESTIONS_IMPORTED",
    entityType: "Exam",
    entityId: exam._id.toString(),
    meta: { count: parsed.questions.length, source: parsed.source },
  });

  return NextResponse.json({
    questions: parsed.questions,
    totalMarks,
    source: parsed.source,
  });
}