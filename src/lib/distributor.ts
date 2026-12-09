import { connectDB } from "@/lib/db";
import { Distribution } from "@/models/Distribution";
import { Exam } from "@/models/Exam";
import { createOpaqueToken, hashToken } from "@/lib/security/tokens";
import { writeAudit } from "@/lib/security/audit";

let lastSweep = 0;

/**
 * Releases queued papers to all assigned centers when releaseAt has passed.
 * Skips repeat sweeps so opening a page does not scan the database every time.
 */
export async function releaseDueDistributions() {
  const nowMs = Date.now();
  if (nowMs - lastSweep < 60_000) {
    return { scanned: 0, released: 0 };
  }
  lastSweep = nowMs;

  await connectDB();
  const now = new Date();

  const due = await Distribution.find({
    status: { $in: ["PENDING", "QUEUED"] },
    releaseAt: { $lte: now },
  }).limit(200);

  let released = 0;

  for (const dist of due) {
    try {
      const token = createOpaqueToken();
      dist.status = "RELEASED";
      dist.releasedAt = now;
      dist.downloadTokenHash = hashToken(token);
      await dist.save();

      await Exam.findByIdAndUpdate(dist.examId, {
        status: "DISTRIBUTED",
      });

      released += 1;
    } catch (error) {
      dist.status = "FAILED";
      dist.failReason =
        error instanceof Error ? error.message : "Unknown release error";
      await dist.save();
    }
  }

  if (released > 0) {
    await writeAudit({
      action: "DISTRIBUTION_AUTO_RELEASE",
      entityType: "Distribution",
      meta: { released, at: now.toISOString() },
    });
  }

  return { scanned: due.length, released };
}
