import { and, eq, inArray } from "drizzle-orm";
import { appointments, db, services } from "@/shared/models";
import { fail, type ActionResult } from "@/shared/interfaces";
import { findFreeSlots, isSlotFree, withMasterLock } from "@/entities/appointment/api/availability.service";

// interface
export type AppointmentRow = typeof appointments.$inferSelect;

export async function listRescheduleSlots(appointment: AppointmentRow, date: string) {
  const [service] = await db.select().from(services).where(eq(services.id, appointment.serviceId));
  if (!service) return [];

  return findFreeSlots({
    masterId: appointment.masterId,
    date,
    durationMin: service.durationMin,
    excludeId: appointment.id,
  });
}

export async function rescheduleAppointment(
  appointment: AppointmentRow,
  date: string,
  startsAt: string,
): Promise<ActionResult> {
  const start = new Date(startsAt);

  return withMasterLock(appointment.masterId, async (tx) => {
    const [service] = await tx.select().from(services).where(eq(services.id, appointment.serviceId));
    if (!service) return fail("Service not found");

    const slots = await findFreeSlots(
      { masterId: appointment.masterId, date, durationMin: service.durationMin, excludeId: appointment.id },
      tx,
    );

    if (!isSlotFree(slots, start)) return fail("This time is already taken, choose another");

    const [updated] = await tx
      .update(appointments)
      .set({ startsAt: start, endsAt: new Date(start.getTime() + service.durationMin * 60_000), status: "pending" })
      .where(and(eq(appointments.id, appointment.id), eq(appointments.masterId, appointment.masterId), inArray(appointments.status, ["pending", "confirmed"])))
      .returning({ id: appointments.id });

    return updated ? ({ ok: true } as ActionResult) : fail("The booking cannot be rescheduled");
  });
}
