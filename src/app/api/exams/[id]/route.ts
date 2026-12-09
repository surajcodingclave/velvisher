import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { jsonError, requireSession } from "@/lib/api";
import { Exam } from "@/models/Exam";
import { Question } from "@/models/Question";
import { Distribution } from "@/models/Distribution";
import { Paper } from "@/models/Paper";
import { writeAudit } from "@/lib/security/audit";
import { EXAM_TYPES, examTypeFromQuestions } from "@/lib/exam-types";

const updateSchema = z.object({
  examType: z.enum(EXAM_TYPES).optional(),
  title: z.string().min(3).max(200).optional(),
  subject: z.string().min(2).max(120).optional(),
  code: z.string().min(3).max(40).optional(),
  instructions: z.string().max(4000).optional(),
  agencyName: z.string().min(2).max(160).optional(),
  academicYear: z.string().max(40).optional(),
  semester: z.string().max(40).optional(),
  session: z.string().max(40).optional(),
  examDateLabel: z.string().max(120).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  releaseAt: z.string().datetime().nullable().optional(),
  durationMinutes: z.number().int().min(15).max(600).optional(),
  totalMarks: z.number().min(1).max(1000).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER", "CENTER"], req);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  await connectDB();

  const exam = await Exam.findById(id).lean();
  if (!exam) return jsonError("Exam not found", 404);

  const questions = await Question.find({ examId: id }).sort({ order: 1 }).lean();
  const distributions = await Distribution.find({ examId: id }).lean();

  return NextResponse.json({
    exam: {
      ...exam,
      examType: examTypeFromQuestions(exam.examType, questions),
    },
    questions,
    distributions,
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input");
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

  const patch = parsed.data;
  if (patch.title) exam.title = patch.title;
  if (patch.subject) exam.subject = patch.subject;
  if (patch.code) exam.code = patch.code.toUpperCase();
  if (patch.instructions !== undefined) exam.instructions = patch.instructions;
  if (patch.examType) exam.examType = patch.examType;
  if (patch.agencyName) exam.agencyName = patch.agencyName;
  if (patch.academicYear !== undefined) exam.academicYear = patch.academicYear;
  if (patch.semester !== undefined) exam.semester = patch.semester;
  if (patch.session) exam.session = patch.session;
  if (patch.examDateLabel !== undefined) exam.examDateLabel = patch.examDateLabel;
  if (patch.durationMinutes) exam.durationMinutes = patch.durationMinutes;
  if (patch.totalMarks) exam.totalMarks = patch.totalMarks;
  if (patch.scheduledAt !== undefined) {
    exam.scheduledAt = patch.scheduledAt ? new Date(patch.scheduledAt) : null;
  }
  if (patch.releaseAt !== undefined) {
    exam.releaseAt = patch.releaseAt ? new Date(patch.releaseAt) : null;
  }

  await exam.save();
  return NextResponse.json({ exam });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  await connectDB();
  const exam = await Exam.findById(id);
  if (!exam) return jsonError("Exam not found", 404);

  if (
    session.user.role !== "ADMIN" &&
    exam.createdBy.toString() !== session.user.id
  ) {
    return jsonError("Forbidden", 403);
  }

  await Promise.all([
    Question.deleteMany({ examId: exam._id }),
    Distribution.deleteMany({ examId: exam._id }),
    Paper.deleteMany({ examId: exam._id }),
    Exam.deleteOne({ _id: exam._id }),
  ]);

  await writeAudit({
    actorId: session.user.id,
    action: "EXAM_DELETED",
    entityType: "Exam",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
