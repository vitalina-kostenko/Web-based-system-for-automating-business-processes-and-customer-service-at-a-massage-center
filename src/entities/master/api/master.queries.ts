import { and, asc, eq, isNull, sql } from "drizzle-orm";
import {
  db,
  locations,
  masterPhotos,
  masterSchedules,
  masterServices,
  masters,
  services,
  staffInvites,
  user,
  type DbExecutor,
} from "@/shared/models";
import { hashInviteToken } from "@/shared/services/auth/invite-token.util";
import { isMasterAway, listTimeOff } from "@/entities/master/api/time-off.queries";
import type { WorkWindow } from "@/entities/master/model/master.types";

export async function listMastersWithSchedule() {
  const [masterRows, scheduleRows, timeOff] = await Promise.all([
    db.select().from(masters).orderBy(asc(masters.name)),
    db.select().from(masterSchedules),
    listTimeOff(),
  ]);

  return masterRows.sort((a, b) => a.name.localeCompare(b.name, "uk")).map((master) => ({
    ...master,
    schedule: scheduleRows.filter((row) => row.masterId === master.id),
    timeOff: timeOff.filter((row) => row.masterId === master.id),
  }));
}

export async function getWorkWindow(masterId: string, date: string, executor: DbExecutor = db): Promise<WorkWindow> {
  const weekday = new Date(`${date}T00:00:00`).getDay();

  const [row] = await executor
    .select()
    .from(masterSchedules)
    .where(and(eq(masterSchedules.masterId, masterId), eq(masterSchedules.weekday, weekday)));

  if (row && (await isMasterAway(masterId, date, executor))) return null;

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

export async function listSupportTeam() {
  const [members, invites] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.role, "support")),
    db.select().from(staffInvites).where(and(isNull(staffInvites.acceptedAt), eq(staffInvites.role, "support"))),
  ]);

  const now = new Date();

  return { members, invites: invites.filter((invite) => invite.expiresAt > now) };
}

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

export async function getMasterProfile(id: string) {
  const [row] = await db
    .select({ master: masters, city: locations.city, address: locations.address })
    .from(masters)
    .leftJoin(locations, eq(masters.locationId, locations.id))
    .where(eq(masters.id, id));

  if (!row) return null;

  const serviceRows = await db
    .select({ id: services.id, name: services.name, price: services.price, durationMin: services.durationMin })
    .from(masterServices)
    .innerJoin(services, eq(masterServices.serviceId, services.id))
    .where(and(eq(masterServices.masterId, id), eq(services.active, true)));

  return { ...row.master, city: row.city, address: row.address, services: serviceRows };
}

export type MasterProfile = NonNullable<Awaited<ReturnType<typeof getMasterProfile>>>;

export async function listMasterDirectory(filter: { locationId?: string; focus?: string; serviceId?: string } = {}) {
  const conditions = [eq(masters.active, true)];
  if (filter.locationId) conditions.push(eq(masters.locationId, filter.locationId));
  if (filter.focus) conditions.push(sql`${filter.focus} = any(${masters.painFocus})`);

  if (filter.serviceId) {
    conditions.push(sql`exists (select 1 from master_services ms where ms.master_id = ${masters.id} and ms.service_id = ${filter.serviceId})`);
  }

  return db
    .select({
      id: masters.id,
      name: masters.name,
      specialty: masters.specialty,
      experienceYears: masters.experienceYears,
      painFocus: masters.painFocus,
      hasPhoto: masters.hasPhoto,
      locationId: masters.locationId,
      city: locations.city,
    })
    .from(masters)
    .leftJoin(locations, eq(masters.locationId, locations.id))
    .where(and(...conditions))
    .orderBy(asc(masters.name));
}

export async function getMasterPhoto(id: string) {
  const [row] = await db.select().from(masterPhotos).where(eq(masterPhotos.masterId, id));

  return row ?? null;
}

export async function findOpenInviteEmail(token: string) {
  const [invite] = await db
    .select({ email: staffInvites.email, expiresAt: staffInvites.expiresAt, acceptedAt: staffInvites.acceptedAt })
    .from(staffInvites)
    .where(eq(staffInvites.tokenHash, hashInviteToken(token)));

  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) return null;

  return invite.email;
}

export async function listActiveMastersWithServices() {
  const rows = await db
    .select({ id: masters.id, name: masters.name, serviceId: masterServices.serviceId })
    .from(masters)
    .innerJoin(masterServices, eq(masterServices.masterId, masters.id))
    .where(eq(masters.active, true));

  const grouped = new Map<string, { id: string; name: string; serviceIds: string[] }>();

  for (const row of rows) {
    const entry = grouped.get(row.id) ?? { id: row.id, name: row.name, serviceIds: [] };
    entry.serviceIds.push(row.serviceId);
    grouped.set(row.id, entry);
  }

  return [...grouped.values()];
}
