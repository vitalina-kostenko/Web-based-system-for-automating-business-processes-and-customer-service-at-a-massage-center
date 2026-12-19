import { randomUUID } from "node:crypto";
import { auditLog, db, type DbExecutor } from "../db";

// interface
export type AuditActor = { id?: string | null; name?: string; role?: string } | null;

/** Прибирає з деталей усе, що схоже на секрет, перед записом у журнал. */
export function sanitizeDetails(details: Record<string, unknown>): Record<string, unknown> {
  const blocked = /pass|secret|token|code|card|cvv|key/i;
  return Object.fromEntries(
    Object.entries(details)
      .filter(([key]) => !blocked.test(key))
      .map(([key, value]) => [key, typeof value === "string" && value.length > 200 ? `${value.slice(0, 200)}…` : value]),
  );
}

/** Запис у журнал дій. Не кидає помилок: журнал не має ламати основну дію. */
export async function audit(
  actor: AuditActor,
  action: string,
  target: { type?: string; id?: string | null } = {},
  details: Record<string, unknown> = {},
  executor: DbExecutor = db,
) {
  try {
    await executor.insert(auditLog).values({
      id: randomUUID(),
      actorId: actor?.id ?? null,
      actorName: actor?.name ?? "",
      actorRole: actor?.role ?? "",
      action,
      targetType: target.type ?? "",
      targetId: target.id ?? null,
      details: sanitizeDetails(details),
    });
  } catch (error) {
    console.error("[audit] failed", action, error);
  }
}
