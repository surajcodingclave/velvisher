import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { extractQuestionsFromText } from "@/lib/ai/extract-questions";
import { saveExtractedQuestions } from "@/lib/exam-questions";
import { EXAM_TYPES, type ExamType } from "@/lib/exam-types";
import { Exam } from "@/models/Exam";
import { writeAudit } from "@/lib/security/audit";

const schema = z.object({
  rawText: z.string().min(20).max(50000),
  defaultMarks: z.number().min(0.5).max(100).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const limited = applyRateLimit(
    `extract:${req.headers.get("x-forwarded-for") || "local"}`,
    10
  );
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid input");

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

  const extracted = await extractQuestionsFromText(
    parsed.data.rawText,
    parsed.data.defaultMarks ?? 2,
    examType
  );

  if (!extracted.length) {
    return jsonError("No questions could be extracted from the provided text");
  }

  const totalMarks = await saveExtractedQuestions(
    exam,
    extracted,
    parsed.data.rawText
  );

  await writeAudit({
    actorId: session.user.id,
    action: "QUESTIONS_EXTRACTED",
    entityType: "Exam",
    entityId: exam._id.toString(),
    meta: { count: extracted.length },
  });

  return NextResponse.json({ questions: extracted, totalMarks });
}
