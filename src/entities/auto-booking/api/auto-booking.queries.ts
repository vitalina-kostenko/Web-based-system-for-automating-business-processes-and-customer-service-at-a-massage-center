import { eq } from "drizzle-orm";
import { autoBookings, db } from "@/shared/models";

export type AutoBookingRow = typeof autoBookings.$inferSelect;

export async function getAutoBooking(userId: string) {
  const [row] = await db.select().from(autoBookings).where(eq(autoBookings.userId, userId));

  return row ?? null;
}

export async function listEnabledAutoBookings() {
  return db.select().from(autoBookings).where(eq(autoBookings.enabled, true));
}

export async function saveAutoBooking(input: {
  userId: string;
  enabled: boolean;
  everyDays: number;
  timeOfDay: string;
  serviceId: string;
  masterId: string | null;
  nextDate: string;
}) {
  const { userId, ...rest } = input;

  await db
    .insert(autoBookings)
    .values({ userId, ...rest })
    .onConflictDoUpdate({ target: autoBookings.userId, set: { ...rest, updatedAt: new Date() } });
}

export async function patchAutoBooking(userId: string, patch: Partial<Omit<AutoBookingRow, "userId">>) {
  await db.update(autoBookings).set({ ...patch, updatedAt: new Date() }).where(eq(autoBookings.userId, userId));
}

export async function deleteAutoBooking(userId: string) {
  await db.delete(autoBookings).where(eq(autoBookings.userId, userId));
}
