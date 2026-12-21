import { sql } from "drizzle-orm";
import { db, type DbExecutor } from "@/shared/models";
import { getWorkWindow } from "@/entities/master";
import { getFreeSlots } from "@/entities/appointment/lib/slots.util";
import { listBusyIntervals } from "@/entities/appointment/api/appointment.queries";

// interface
interface ISlotQuery {
  masterId: string;
  date: string;
  durationMin: number;
  excludeId?: string;
}

export async function findFreeSlots(query: ISlotQuery, executor: DbExecutor = db) {
  const dayStart = new Date(`${query.date}T00:00:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);

  const [busy, window] = await Promise.all([
    listBusyIntervals(query.masterId, dayStart, dayEnd, query.excludeId, executor),
    getWorkWindow(query.masterId, query.date, executor),
  ]);

  return getFreeSlots({ date: query.date, durationMin: query.durationMin, busy, window });
}

export function isSlotFree(slots: Date[], start: Date) {
  return slots.some((slot) => slot.getTime() === start.getTime());
}

export function withMasterLock<T>(masterId: string, work: (tx: DbExecutor) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${masterId}))`);

    return work(tx);
  });
}
