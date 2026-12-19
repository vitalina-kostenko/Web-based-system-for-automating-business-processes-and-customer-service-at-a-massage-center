import { and, asc, eq, isNull } from "drizzle-orm";
import { db, masterSchedules, masters, staffInvites, user, type DbExecutor } from "@/shared/lib/db";
import type { WorkWindow } from "../model/master.types";

export async function listMastersWithSchedule() {
  const [masterRows, scheduleRows] = await Promise.all([
    db.select().from(masters).orderBy(asc(masters.name)),
    db.select().from(masterSchedules),
  ]);
  return masterRows.map((master) => ({
    ...master,
    schedule: scheduleRows.filter((row) => row.masterId === master.id),
  }));
}

export async function getWorkWindow(masterId: string, date: string, executor: DbExecutor = db): Promise<WorkWindow> {
  const weekday = new Date(`${date}T00:00:00`).getDay();
  const [row] = await executor
    .select()
    .from(masterSchedules)
    .where(and(eq(masterSchedules.masterId, masterId), eq(masterSchedules.weekday, weekday)));
  return row ? { startMin: row.startMin, endMin: row.endMin } : null;
}

export async function listActiveMasters() {
  return db.select().from(masters).where(eq(masters.active, true)).orderBy(asc(masters.name));
}

export async function getMasterByUserId(userId: string) {
  const [master] = await db.select().from(masters).where(eq(masters.userId, userId));
  return master ?? null;
}

export async function getMasterById(masterId: string, executor: DbExecutor = db) {
  const [master] = await executor.select().from(masters).where(eq(masters.id, masterId));
  return master ?? null;
}

// Команда: майстри з підключеним акаунтом та активні запрошення.
export async function listTeam() {
  const [rows, invites] = await Promise.all([
    db
      .select({ master: masters, email: user.email, name: user.name })
      .from(masters)
      .leftJoin(user, eq(masters.userId, user.id))
      .orderBy(asc(masters.name)),
    db.select().from(staffInvites).where(isNull(staffInvites.acceptedAt)),
  ]);
  const now = new Date();
  return rows.map(({ master, email, name }) => ({
    ...master,
    account: email ? { email, name: name ?? "" } : null,
    invite: invites
      .filter((invite) => invite.masterId === master.id && invite.expiresAt > now)
      .map(({ id, email: inviteEmail, expiresAt }) => ({ id, email: inviteEmail, expiresAt }))[0] ?? null,
  }));
}
