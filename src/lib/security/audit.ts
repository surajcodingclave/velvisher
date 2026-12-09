import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";

export async function writeAudit(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  ip?: string | null;
  meta?: Record<string, unknown>;
}) {
  await connectDB();
  await AuditLog.create({
    actorId: input.actorId || null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId || null,
    ip: input.ip || null,
    meta: input.meta || {},
  });
}
