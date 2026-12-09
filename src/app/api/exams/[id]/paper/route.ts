import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { extractQuestionsFromText } from "@/lib/ai/extract-questions";
import { examTypeFromQuestions } from "@/lib/exam-types";
import { generateQuestionPaperPdf } from "@/lib/pdf/generate-paper";
import { Exam } from "@/models/Exam";
import { Question } from "@/models/Question";
import { Paper } from "@/models/Paper";
import { writeAudit } from "@/lib/security/audit";

type Params = { params: Promise<{ id: string }> };

export const runtime = "nodejs";
export const maxDuration = 60;

function canManageExam(
  session: { user: { id?: string; role?: string } },
  exam: { createdBy?: { toString(): string } }
) {
  if (session.user.role === "ADMIN") return true;
  if (!exam.createdBy || !session.user.id) return true;
  return exam.createdBy.toString() === session.user.id;
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
  const limited = applyRateLimit(
    `paper:${req.headers.get("x-forwarded-for") || "local"}`,
    10
  );
  if (limited) return limited;

  const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  await connectDB();

  const exam = await Exam.findById(id);
  if (!exam) return jsonError("Exam not found", 404);

  if (!canManageExam(session, exam)) {
    return jsonError("Forbidden", 403);
  }

  const stored = await Question.find({ examId: id }).sort({ order: 1 }).lean();
  if (!stored.length && !exam.rawQuestionText?.trim()) {
    return jsonError("Add or import questions before generating the paper");
  }

  const examType = examTypeFromQuestions(exam.examType, stored);

  const fromBank = stored.map((q, i) => ({
    order: i + 1,
    type: examType === "MCQ" ? "MCQ" : q.type || "SHORT",
    text: q.text,
    options:
      examType === "MCQ"
        ? (q.options || []).map((o) => o.trim()).filter(Boolean)
        : [],
    marks: q.marks,
    answerKey: "",
  }));

  let paperQuestions = fromBank.filter((q) => q.text.trim());

  if (!paperQuestions.length) {
    const examinerDraft = exam.rawQuestionText || "";
    const extracted = await extractQuestionsFromText(
      examinerDraft,
      2,
      examType
    );
    paperQuestions = extracted.map((q, i) => ({
      order: i + 1,
      type: examType === "MCQ" ? "MCQ" : q.type,
      text: q.text,
      options: examType === "MCQ" ? (q.options || []).map((o) => o.trim()).filter(Boolean) : [],
      marks: q.marks,
      answerKey: "",
    }));
  }

  if (!paperQuestions.length) {
    return jsonError("AI could not extract questions for the candidate paper");
  }

  const totalMarks = paperQuestions.reduce((sum, q) => sum + q.marks, 0);

  const pdf = await generateQuestionPaperPdf(
    {
      title: exam.title,
      subject: exam.subject,
      code: exam.code,
      instructions: exam.instructions || "",
      agencyName: exam.agencyName || "VELVISHER Exam Agency",
      academicYear: exam.academicYear || "",
      semester: exam.semester || "",
      session: exam.session || "",
      examDateLabel: exam.examDateLabel || "",
      durationMinutes: exam.durationMinutes,
      totalMarks,
      scheduledAt: exam.scheduledAt,
      examType,
    },
    paperQuestions
  );

  const existing = await Paper.findOne({ examId: exam._id });
  let paper;
  if (existing) {
    existing.pdfBuffer = pdf.buffer;
    existing.checksum = pdf.checksum;
    existing.fileName = pdf.fileName;
    existing.version += 1;
    if (session.user.id) existing.generatedBy = session.user.id as never;
    existing.locked = true;
    paper = await existing.save();
  } else {
    paper = await Paper.create({
      examId: exam._id,
      fileName: pdf.fileName,
      pdfBuffer: pdf.buffer,
      checksum: pdf.checksum,
      generatedBy: session.user.id || exam.createdBy,
      locked: true,
    });
  }

  exam.paperId = paper._id;
  if (exam.status === "DRAFT" || exam.status === "READY") {
    exam.status = "READY";
  }
  await exam.save();

  await writeAudit({
    actorId: session.user.id,
    action: "PAPER_GENERATED",
    entityType: "Paper",
    entityId: paper._id.toString(),
    meta: { examId: exam._id.toString(), version: paper.version },
  });

  return NextResponse.json({
    paper: {
      id: paper._id,
      fileName: paper.fileName,
      checksum: paper.checksum,
      version: paper.version,
    },
  });
  } catch (error) {
    console.error("PAPER_GENERATE_FAILED", error);
    return jsonError(
      error instanceof Error ? error.message : "PDF generation failed",
      500
    );
  }
}

export async function GET(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  await connectDB();

  const exam = await Exam.findById(id);
  if (!exam) return jsonError("Exam not found", 404);

  if (
    session.user.role !== "ADMIN" &&
    exam.createdBy &&
    session.user.id &&
    exam.createdBy.toString() !== session.user.id
  ) {
    return jsonError("Forbidden", 403);
  }

  const paper = await Paper.findOne({ examId: id });
  if (!paper) return jsonError("Paper not generated yet", 404);

  const bytes = Buffer.isBuffer(paper.pdfBuffer)
    ? paper.pdfBuffer
    : Buffer.from(paper.pdfBuffer);

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${paper.fileName}"`,
      "X-Paper-Checksum": paper.checksum,
      "Cache-Control": "no-store",
    },
  });
}
