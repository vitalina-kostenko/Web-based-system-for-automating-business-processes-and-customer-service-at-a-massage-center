import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { withMasterLock } from "@/entities/appointment";
import { findTimeOff, type TimeOffReason } from "@/entities/master";
import { TIME_OFF_MAX_DAYS } from "@/shared/constants/time-off.constants";
import { appointments, db, masters, masterTimeOff, services } from "@/shared/models";
import { audit, type AuditActor } from "@/shared/services/audit/audit.service";
import { parseIso, todayIso } from "@/shared/utils/calendar-grid.util";
import type { ActionResult } from "@/shared/interfaces";

// interface
export interface ITimeOffInput { masterId: string; from: string; to: string; reason: TimeOffReason }
export interface IAffectedVisit { id: string; userId: string; startsAt: Date; serviceName: string }

const DAY_MS = 86_400_000;

function checkPeriod(from: string, to: string): string | null {
  if (!parseIso(from) || !parseIso(to)) return "Choose the first and the last day";
  if (from > to) return "The last day cannot be earlier than the first one";
  if (to < todayIso()) return "This period is already over";
  if ((Date.parse(to) - Date.parse(from)) / DAY_MS >= TIME_OFF_MAX_DAYS) return "The period is too long. The limit is 180 days.";

  return null;
}

export async function addTimeOff(admin: AuditActor, input: ITimeOffInput): Promise<ActionResult<{ affected: IAffectedVisit[]; masterName: string; masterUserId: string | null }>> {
  const problem = checkPeriod(input.from, input.to);
  if (problem) return { ok: false, error: problem };

  return withMasterLock(input.masterId, async (tx) => {
    const [master] = await tx.select().from(masters).where(eq(masters.id, input.masterId));
    if (!master) return { ok: false, error: "Master not found" };
    if (await findTimeOff(master.id, input.from, input.to, tx)) return { ok: false, error: "These days overlap with another absence" };
    const id = randomUUID();
    await tx.insert(masterTimeOff).values({ id, masterId: master.id, fromDate: input.from, toDate: input.to, reason: input.reason });

    const open = await tx
      .select({ id: appointments.id, userId: appointments.userId, startsAt: appointments.startsAt, serviceName: services.name })
      .from(appointments)
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .where(and(eq(appointments.masterId, master.id), inArray(appointments.status, ["pending", "confirmed"]), gt(appointments.startsAt, new Date())))
      .orderBy(asc(appointments.startsAt));

    const affected = open.filter((visit) => todayIso(visit.startsAt) >= input.from && todayIso(visit.startsAt) <= input.to);
    await audit(admin, "schedule.time_off", { type: "master", id: master.id }, { from: input.from, to: input.to, reason: input.reason, bookings: affected.length }, tx);

    return { ok: true, affected, masterName: master.name, masterUserId: master.userId };
  });
}

export async function removeTimeOff(admin: AuditActor, id: string): Promise<ActionResult> {
  const [removed] = await db.delete(masterTimeOff).where(eq(masterTimeOff.id, id)).returning();
  if (!removed) return { ok: false, error: "This absence has already been removed" };
  await audit(admin, "schedule.time_off_remove", { type: "master", id: removed.masterId }, { from: removed.fromDate, to: removed.toDate });

  return { ok: true };
}
