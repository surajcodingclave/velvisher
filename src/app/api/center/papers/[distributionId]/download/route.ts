import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { jsonError, requireSession } from "@/lib/api";
import { Distribution } from "@/models/Distribution";
import { Paper } from "@/models/Paper";
import { Exam } from "@/models/Exam";
import { writeAudit } from "@/lib/security/audit";

type Params = { params: Promise<{ distributionId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["CENTER", "ADMIN"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { distributionId } = await params;
  await connectDB();

  const dist = await Distribution.findById(distributionId);
  if (!dist) return jsonError("Distribution not found", 404);

  if (
    session.user.role === "CENTER" &&
    dist.centerId.toString() !== session.user.centerId
  ) {
    return jsonError("Forbidden", 403);
  }

  if (!["RELEASED", "DOWNLOADED"].includes(dist.status)) {
    return jsonError(
      "Paper is sealed until the scheduled release time",
      403
    );
  }

  const paper = await Paper.findOne({ examId: dist.examId });
  const exam = await Exam.findById(dist.examId);
  if (!paper || !exam) return jsonError("Paper unavailable", 404);

  dist.status = "DOWNLOADED";
  dist.downloadedAt = new Date();
  await dist.save();

  await writeAudit({
    actorId: session.user.id,
    action: "PAPER_DOWNLOADED",
    entityType: "Distribution",
    entityId: dist._id.toString(),
    ip: req.headers.get("x-forwarded-for"),
    meta: { examId: exam._id.toString(), checksum: paper.checksum },
  });

  return new NextResponse(new Uint8Array(paper.pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${paper.fileName}"`,
      "X-Paper-Checksum": paper.checksum,
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
