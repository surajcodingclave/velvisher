import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { jsonError, requireSession } from "@/lib/api";
import { releaseDueDistributions } from "@/lib/distributor";
import { Distribution } from "@/models/Distribution";
import { Exam } from "@/models/Exam";

export async function GET(req: NextRequest) {
  const authResult = await requireSession(["CENTER", "ADMIN"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  // Opportunistically release due papers on center poll
  await releaseDueDistributions();
  await connectDB();

  const centerId =
    session.user.role === "CENTER"
      ? session.user.centerId
      : req.nextUrl.searchParams.get("centerId");

  if (!centerId) return jsonError("Center not linked to this account", 400);

  const distributions = await Distribution.find({ centerId })
    .sort({ releaseAt: 1 })
    .lean();

  const examIds = distributions.map((d) => d.examId);
  const exams = await Exam.find({ _id: { $in: examIds } }).lean();
  const examMap = new Map(exams.map((e) => [e._id.toString(), e]));

  const items = distributions.map((d) => ({
    distribution: d,
    exam: examMap.get(d.examId.toString()) || null,
    available: ["RELEASED", "DOWNLOADED"].includes(d.status),
  }));

  return NextResponse.json({ items });
}
