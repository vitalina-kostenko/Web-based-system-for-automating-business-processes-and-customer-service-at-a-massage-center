import { and, asc, eq } from "drizzle-orm";
import { db, masters, masterServices, services, user as userTable } from "@/shared/models";
import { dayKey } from "@/entities/habit";
import { findFreeSlots, listAppointments } from "@/entities/appointment";
import {
  bookingWindow,
  candidateDates,
  getAutoBooking,
  nextAfterBooking,
  patchAutoBooking,
  pickSlot,
  type AutoBookingRow,
} from "@/entities/auto-booking";
import { bookAppointment, type BookingResult } from "@/features/book-appointment";
import { claimReminder, releaseReminder } from "@/entities/telegram";
import { audit } from "@/shared/services/audit/audit.service";

export type AutoOutcome =
  | { status: "booked"; appointmentId: string; startsAt: Date; masterName: string; serviceName: string }
  | { status: "not_due" }
  | { status: "no_slot" }
  | { status: "failed"; reason: string };

const METHODS = ["package", "wallet", "onsite"] as const;

async function candidateMasters(row: AutoBookingRow, locationId: string | null) {
  const where = [eq(masters.active, true), eq(masterServices.serviceId, row.serviceId)];

  if (row.masterId) where.push(eq(masters.id, row.masterId));
  else if (locationId) where.push(eq(masters.locationId, locationId));

  return db
    .select({ id: masters.id, name: masters.name })
    .from(masters)
    .innerJoin(masterServices, eq(masterServices.masterId, masters.id))
    .where(and(...where))
    .orderBy(asc(masters.name));
}

export async function runAutoBooking(row: AutoBookingRow, now = new Date()): Promise<AutoOutcome> {
  if (!bookingWindow(row.nextDate, now).due) return { status: "not_due" };
  const key = `auto-run:${row.userId}:${dayKey(now)}`;
  if (!(await claimReminder(key))) return { status: "not_due" };

  try {
    const fresh = await getAutoBooking(row.userId);
    if (!fresh?.enabled || fresh.nextDate !== row.nextDate) return { status: "not_due" };

    return await bookNext(fresh, now);
  } finally {
    await releaseReminder(key);
  }
}

async function bookNext(row: AutoBookingRow, now: Date): Promise<AutoOutcome> {
  const { effective } = bookingWindow(row.nextDate, now);

  const [account] = await db.select().from(userTable).where(eq(userTable.id, row.userId));
  if (!account) return { status: "failed", reason: "Account not found" };
  const [service] = await db.select().from(services).where(and(eq(services.id, row.serviceId), eq(services.active, true)));

  if (!service) {
    await patchAutoBooking(row.userId, { enabled: false, lastResult: "The service is no longer available, auto-booking is switched off" });

    return { status: "failed", reason: "The service is no longer available" };
  }

  const existing = await listAppointments({ userId: row.userId });
  const clash = existing.find((a) => a.status !== "cancelled" && dayKey(a.startsAt) === effective && a.startsAt > now);

  if (clash) {
    await patchAutoBooking(row.userId, { nextDate: nextAfterBooking(effective, row.everyDays), lastResult: "You already have a booking for this day" });

    return { status: "not_due" };
  }

  const [pref] = await db.select({ loc: userTable.preferredLocationId }).from(userTable).where(eq(userTable.id, row.userId));
  const candidates = await candidateMasters(row, pref?.loc ?? null);
  let lastError = "";

  for (const date of candidateDates(effective)) {
    for (const master of candidates) {
      const slots = await findFreeSlots({ masterId: master.id, date, durationMin: service.durationMin });
      const slot = pickSlot(slots, row.timeOfDay);
      if (!slot) continue;
      let result: BookingResult | null = null;

      for (const method of METHODS) {
        result = await bookAppointment(
          { id: account.id, name: account.name, email: account.email },
          { masterId: master.id, serviceId: service.id, date, startsAt: slot.toISOString(), paymentMethod: method, notes: "Auto-booking" },
        );

        if (result.ok) break;
      }

      if (result?.ok) {
        await patchAutoBooking(row.userId, {
          nextDate: nextAfterBooking(date, row.everyDays),
          lastBookedAt: now,
          lastResult: `Booked for ${date}`,
        });

        await audit({ id: row.userId }, "auto_booking.booked", { type: "appointment", id: result.appointmentId }, { date, method: result.method });

        return { status: "booked", appointmentId: result.appointmentId, startsAt: slot, masterName: master.name, serviceName: service.name };
      }

      if (result && !result.ok) lastError = result.error;
    }
  }

  const reason = lastError || "No free slots near the preferred time";
  await patchAutoBooking(row.userId, { lastResult: reason });

  return lastError ? { status: "failed", reason } : { status: "no_slot" };
}
