import { and, asc, eq } from "drizzle-orm";
import { db, masters, masterServices, services, user as userTable } from "@/shared/lib/db";
import { dayKey } from "@/entities/habit";
import { findFreeSlots, listAppointments } from "@/entities/appointment";
import {
  bookingWindow,
  candidateDates,
  nextAfterBooking,
  patchAutoBooking,
  pickSlot,
  type AutoBookingRow,
} from "@/entities/auto-booking";
import { bookAppointment, type BookingResult } from "@/features/book-appointment";
import { audit } from "@/shared/lib/audit/audit.service";

export type AutoOutcome =
  | { status: "booked"; appointmentId: string; startsAt: Date; masterName: string; serviceName: string }
  | { status: "not_due" }
  | { status: "no_slot" }
  | { status: "failed"; reason: string };

/** Способи оплати за порядком: спершу пакет, потім гаманець, насамкінець оплата на місці. */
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

/**
 * Один крок автозапису для одного клієнта: якщо дата візиту вже в горизонті, шукає вільне вікно
 * біля бажаного часу (на запланований день і два наступні) і бронює. Нічого не робить, якщо слота немає.
 */
export async function runAutoBooking(row: AutoBookingRow, now = new Date()): Promise<AutoOutcome> {
  const { effective, due } = bookingWindow(row.nextDate, now);
  if (!due) return { status: "not_due" };

  const [account] = await db.select().from(userTable).where(eq(userTable.id, row.userId));
  if (!account) return { status: "failed", reason: "Акаунт не знайдено" };
  const [service] = await db.select().from(services).where(and(eq(services.id, row.serviceId), eq(services.active, true)));
  if (!service) {
    await patchAutoBooking(row.userId, { enabled: false, lastResult: "Послуга більше недоступна, автозапис вимкнено" });
    return { status: "failed", reason: "Послуга більше недоступна" };
  }

  // Якщо на цей день уже є активний запис (наприклад, клієнт записався сам), просто рухаємо розклад далі.
  const existing = await listAppointments({ userId: row.userId });
  const clash = existing.find((a) => a.status !== "cancelled" && dayKey(a.startsAt) === effective && a.startsAt > now);
  if (clash) {
    await patchAutoBooking(row.userId, { nextDate: nextAfterBooking(effective, row.everyDays), lastResult: "Запис на цей день уже є" });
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
          { masterId: master.id, serviceId: service.id, date, startsAt: slot.toISOString(), paymentMethod: method, notes: "Автозапис" },
        );
        if (result.ok) break;
      }
      if (result?.ok) {
        await patchAutoBooking(row.userId, {
          nextDate: nextAfterBooking(date, row.everyDays),
          lastBookedAt: now,
          lastResult: `Записано на ${date}`,
        });
        await audit({ id: row.userId }, "auto_booking.booked", { type: "appointment", id: result.appointmentId }, { date, method: result.method });
        return { status: "booked", appointmentId: result.appointmentId, startsAt: slot, masterName: master.name, serviceName: service.name };
      }
      if (result && !result.ok) lastError = result.error;
    }
  }
  const reason = lastError || "Немає вільних вікон біля бажаного часу";
  await patchAutoBooking(row.userId, { lastResult: reason });
  return lastError ? { status: "failed", reason } : { status: "no_slot" };
}

