import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";
import { findFreeSlots, isSlotFree, withMasterLock, type AppointmentRow } from "@/entities/appointment";
import { isMasterAway } from "@/entities/master";
import { appointments, db, masters, masterServices, services, type DbExecutor } from "@/shared/models";
import { fail, type ActionResult } from "@/shared/interfaces";
import { todayIso } from "@/shared/utils/calendar-grid.util";

// constant
const LIMIT = 6;

async function candidates(visit: AppointmentRow, executor: DbExecutor) {
  const [current] = await executor.select({ locationId: masters.locationId }).from(masters).where(eq(masters.id, visit.masterId));
  if (!current) return [];

  return executor
    .select({ id: masters.id, name: masters.name, specialty: masters.specialty, userId: masters.userId })
    .from(masters)
    .innerJoin(masterServices, eq(masterServices.masterId, masters.id))
    .where(
      and(
        eq(masters.active, true),
        eq(masterServices.serviceId, visit.serviceId),
        ne(masters.id, visit.masterId),
        current.locationId ? eq(masters.locationId, current.locationId) : isNull(masters.locationId),
      ),
    )
    .orderBy(asc(masters.name));
}

async function isFreeAt(masterId: string, visit: AppointmentRow, durationMin: number, executor: DbExecutor) {
  return isSlotFree(await findFreeSlots({ masterId, date: todayIso(visit.startsAt), durationMin }, executor), visit.startsAt);
}

export async function listReplacements(visit: AppointmentRow) {
  if (!(await isMasterAway(visit.masterId, todayIso(visit.startsAt)))) return [];
  const [service] = await db.select().from(services).where(eq(services.id, visit.serviceId));
  if (!service) return [];
  const free: { id: string; name: string; specialty: string }[] = [];

  for (const master of await candidates(visit, db)) {
    if (free.length === LIMIT) break;
    if (await isFreeAt(master.id, visit, service.durationMin, db)) free.push({ id: master.id, name: master.name, specialty: master.specialty });
  }

  return free;
}

export async function replaceMaster(visit: AppointmentRow, masterId: string): Promise<ActionResult<{ masterName: string; masterUserId: string | null }>> {
  return withMasterLock(masterId, async (tx) => {
    if (!(await isMasterAway(visit.masterId, todayIso(visit.startsAt), tx))) return fail("Your master is available on this day again. Refresh the page.");
    const master = (await candidates(visit, tx)).find((item) => item.id === masterId);
    const [service] = await tx.select().from(services).where(eq(services.id, visit.serviceId));
    if (!master || !service) return fail("Master not found");
    if (!(await isFreeAt(masterId, visit, service.durationMin, tx))) return fail("This time is already taken, choose another");

    const [updated] = await tx
      .update(appointments)
      .set({ masterId, status: "pending" })
      .where(
        and(
          eq(appointments.id, visit.id),
          eq(appointments.masterId, visit.masterId),
          eq(appointments.startsAt, visit.startsAt),
          inArray(appointments.status, ["pending", "confirmed"]),
        ),
      )
      .returning({ id: appointments.id });

    return updated ? { ok: true, masterName: master.name, masterUserId: master.userId } : fail("The booking has already changed, refresh the page");
  });
}
