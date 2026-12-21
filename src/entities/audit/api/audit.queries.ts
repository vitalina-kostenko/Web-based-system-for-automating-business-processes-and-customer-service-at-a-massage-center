import { and, desc, eq, gte, type SQL } from "drizzle-orm";
import { auditLog, db } from "@/shared/models";

export async function listAudit(filter: { action?: string; actorId?: string; sinceDays?: number; limit?: number } = {}) {
  const conditions: SQL[] = [];
  if (filter.action) conditions.push(eq(auditLog.action, filter.action));
  if (filter.actorId) conditions.push(eq(auditLog.actorId, filter.actorId));
  if (filter.sinceDays) conditions.push(gte(auditLog.createdAt, new Date(Date.now() - filter.sinceDays * 86_400_000)));

  return db
    .select()
    .from(auditLog)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(filter.limit ?? 200);
}
