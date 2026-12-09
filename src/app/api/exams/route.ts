import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { Exam } from "@/models/Exam";
import { Question } from "@/models/Question";
import { writeAudit } from "@/lib/security/audit";
import { EXAM_TYPES, examTypeFromQuestions, resolveExamType } from "@/lib/exam-types";

const createSchema = z.object({
  examType: z.enum(EXAM_TYPES),
  title: z.string().min(3).max(200),
  subject: z.string().min(2).max(120),
  code: z.string().min(3).max(40),
  instructions: z.string().max(4000).optional(),
  agencyName: z.string().min(2).max(160).optional(),
  academicYear: z.string().max(40).optional(),
  semester: z.string().max(40).optional(),
  session: z.string().max(40).optional(),
  examDateLabel: z.string().max(120).optional(),
  scheduledAt: z.string().datetime().optional(),
  releaseAt: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(15).max(600),
  totalMarks: z.number().min(1).max(1000),
});

export async function GET(req: NextRequest) {
  const limited = applyRateLimit(`exams:list:${req.headers.get("x-forwarded-for") || "local"}`);
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER", "CENTER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  await connectDB();

  const examFields =
    "title code subject status examType scheduledAt durationMinutes totalMarks updatedAt createdBy centerIds";

  if (session.user.role === "CENTER") {
    const exams = await Exam.find({
      centerIds: session.user.centerId,
      status: { $in: ["SCHEDULED", "DISTRIBUTED", "LIVE"] },
    })
      .select(examFields)
      .sort({ scheduledAt: 1 })
      .lean();
    return NextResponse.json({ exams: await withExamTypes(exams) });
  }

  const filter =
    session.user.role === "ADMIN"
      ? {}
      : { createdBy: session.user.id };

  const exams = await Exam.find(filter).select(examFields).sort({ updatedAt: -1 }).lean();
  return NextResponse.json({ exams: await withExamTypes(exams) });
}

async function withExamTypes<T extends { _id: unknown; examType?: unknown }>(exams: T[]) {
  const missing = exams.filter((exam) => !exam.examType).map((exam) => exam._id);
  const mcqIds = missing.length
    ? new Set(
        (await Question.distinct("examId", { examId: { $in: missing }, type: "MCQ" })).map((id) =>
          String(id)
        )
      )
    : null;

  return exams.map((exam) => ({
    ...exam,
    examType: exam.examType
      ? resolveExamType(exam.examType)
      : examTypeFromQuestions(
          exam.examType,
          mcqIds?.has(String(exam._id)) ? [{ type: "MCQ" }] : []
        ),
  }));
}

export async function POST(req: NextRequest) {
  const limited = applyRateLimit(`exams:create:${req.headers.get("x-forwarded-for") || "local"}`, 20);
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid input");

  await connectDB();

  const exists = await Exam.findOne({ code: parsed.data.code.toUpperCase() });
  if (exists) return jsonError("Exam code already exists", 409);

  const exam = await Exam.create({
    title: parsed.data.title,
    subject: parsed.data.subject,
    code: parsed.data.code.toUpperCase(),
    instructions: parsed.data.instructions || "",
    examType: parsed.data.examType,
    agencyName: parsed.data.agencyName || "VELVISHER Exam Agency",
    academicYear: parsed.data.academicYear || "",
    semester: parsed.data.semester || "",
    session: parsed.data.session || "Morning",
    examDateLabel: parsed.data.examDateLabel || "",
    durationMinutes: parsed.data.durationMinutes,
    totalMarks: parsed.data.totalMarks,
    scheduledAt: parsed.data.scheduledAt
      ? new Date(parsed.data.scheduledAt)
      : null,
    releaseAt: parsed.data.releaseAt ? new Date(parsed.data.releaseAt) : null,
    createdBy: session.user.id,
    status: "DRAFT",
  });

  await writeAudit({
    actorId: session.user.id,
    action: "EXAM_CREATED",
    entityType: "Exam",
    entityId: exam._id.toString(),
    ip: req.headers.get("x-forwarded-for"),
  });

  return NextResponse.json(
    {
      exam: {
        ...exam.toObject(),
        _id: exam._id,
        examType: exam.examType === "MCQ" ? "MCQ" : "QA",
      },
    },
    { status: 201 }
  );
}
