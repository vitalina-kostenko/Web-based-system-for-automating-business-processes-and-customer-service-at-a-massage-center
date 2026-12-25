import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db, masterTimeOff, type DbExecutor } from "@/shared/models";

export type TimeOffRow = typeof masterTimeOff.$inferSelect;
export type TimeOffReason = TimeOffRow["reason"];

export async function listTimeOff(executor: DbExecutor = db) {
  return executor.select().from(masterTimeOff).orderBy(asc(masterTimeOff.fromDate));
}

export async function findTimeOff(masterId: string, from: string, to: string, executor: DbExecutor = db) {
  const [row] = await executor
    .select()
    .from(masterTimeOff)
    .where(and(eq(masterTimeOff.masterId, masterId), lte(masterTimeOff.fromDate, to), gte(masterTimeOff.toDate, from)))
    .limit(1);

  return row ?? null;
}

export async function isMasterAway(masterId: string, date: string, executor: DbExecutor = db) {
  return Boolean(await findTimeOff(masterId, date, date, executor));
}
