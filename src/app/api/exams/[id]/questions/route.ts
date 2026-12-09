import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { questionsToRawText, saveExtractedQuestions } from "@/lib/exam-questions";
import { Exam } from "@/models/Exam";
import { writeAudit } from "@/lib/security/audit";
import { QUESTION_TYPES } from "@/models/Question";

const schema = z.object({
  questions: z
    .array(
      z.object({
        order: z.number().int().min(1),
        type: z.enum(QUESTION_TYPES),
        text: z.string().min(1).max(4000),
        options: z.array(z.string().max(500)).max(8).optional(),
        marks: z.number().min(0.5).max(100),
        answerKey: z.string().max(40).optional(),
      })
    )
    .min(1)
    .max(200),
});

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const limited = applyRateLimit(
    `questions:save:${req.headers.get("x-forwarded-for") || "local"}`,
    20
  );
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid questions");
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

  const looksMcq = parsed.data.questions.some(
    (q) =>
      q.type === "MCQ" ||
      (q.options || []).filter((o) => o.trim()).length >= 2
  );
  if (looksMcq) {
    exam.set("examType", "MCQ");
    exam.markModified("examType");
  }
  const examType = looksMcq || exam.examType === "MCQ" ? "MCQ" : "QA";
  const extracted = [];
  for (let i = 0; i < parsed.data.questions.length; i++) {
    const q = parsed.data.questions[i];
    const options = (q.options || []).map((o) => o.trim()).filter(Boolean);
    if (examType === "MCQ") {
      if (options.length < 4) {
        return jsonError(`Question ${i + 1} needs options A, B, C and D`);
      }
      if (!["A", "B", "C", "D"].includes((q.answerKey || "").trim().toUpperCase())) {
        return jsonError(`Question ${i + 1} needs a correct option (A, B, C or D)`);
      }
    }
    extracted.push({
      order: i + 1,
      type:
        examType === "MCQ"
          ? "MCQ"
          : ["SHORT", "LONG", "FILL"].includes(q.type)
            ? q.type
            : "SHORT",
      text: q.text.trim(),
      options: examType === "MCQ" ? options : [],
      marks: q.marks,
      answerKey:
        examType === "MCQ" ? (q.answerKey || "").trim().toUpperCase() : "",
    });
  }

  try {
    const totalMarks = await saveExtractedQuestions(
      exam,
      extracted,
      questionsToRawText(extracted)
    );

    await writeAudit({
      actorId: session.user.id,
      action: "QUESTIONS_SAVED",
      entityType: "Exam",
      entityId: exam._id.toString(),
      meta: { count: extracted.length },
    });

    return NextResponse.json({ questions: extracted, totalMarks });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save questions";
    return jsonError(message);
  }
}