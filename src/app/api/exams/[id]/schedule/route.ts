import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { Exam } from "@/models/Exam";
import { Center } from "@/models/Center";
import { Distribution } from "@/models/Distribution";
import { Paper } from "@/models/Paper";
import { writeAudit } from "@/lib/security/audit";

const schema = z.object({
  scheduledAt: z.string().datetime(),
  releaseAt: z.string().datetime().optional(),
  closesAt: z.string().datetime().optional(),
  centerIds: z.array(z.string()).min(1),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const limited = applyRateLimit(
    `schedule:${req.headers.get("x-forwarded-for") || "local"}`,
    15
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

  const paper = await Paper.findOne({ examId: exam._id });
  if (!paper) return jsonError("Generate the PDF paper before scheduling");

  const centers = await Center.find({
    _id: { $in: parsed.data.centerIds },
    isActive: true,
  });
  if (centers.length !== parsed.data.centerIds.length) {
    return jsonError("One or more centers are invalid");
  }

  const scheduledAt = new Date(parsed.data.scheduledAt);
  const releaseAt = parsed.data.releaseAt
    ? new Date(parsed.data.releaseAt)
    : scheduledAt;
  const closesAt = parsed.data.closesAt
    ? new Date(parsed.data.closesAt)
    : new Date(scheduledAt.getTime() + exam.durationMinutes * 60_000);

  if (releaseAt > scheduledAt) {
    return jsonError("Release time cannot be after the exam start time");
  }

  exam.scheduledAt = scheduledAt;
  exam.releaseAt = releaseAt;
  exam.closesAt = closesAt;
  exam.centerIds = centers.map((c) => c._id);
  exam.status = "SCHEDULED";
  await exam.save();

  await Distribution.deleteMany({ examId: exam._id });
  await Distribution.insertMany(
    centers.map((center) => ({
      examId: exam._id,
      centerId: center._id,
      status: releaseAt <= new Date() ? "QUEUED" : "PENDING",
      releaseAt,
    }))
  );

  await writeAudit({
    actorId: session.user.id,
    action: "EXAM_SCHEDULED",
    entityType: "Exam",
    entityId: exam._id.toString(),
    meta: {
      centerCount: centers.length,
      scheduledAt: scheduledAt.toISOString(),
      releaseAt: releaseAt.toISOString(),
    },
  });

  return NextResponse.json({
    exam,
    message: "Exam scheduled. Papers will auto-release to selected centers.",
  });
}
