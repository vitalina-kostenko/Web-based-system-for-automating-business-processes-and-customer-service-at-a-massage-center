"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db } from "@/shared/lib/db";
import { fail } from "@/shared/lib/action-result.types";
import { requireUser } from "@/shared/lib/auth/session.service";
import { isEditable } from "@/entities/appointment";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";
import { listRescheduleSlots, rescheduleAppointment } from "./reschedule.service";

const slotsSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const rescheduleSchema = slotsSchema.extend({ startsAt: z.string().datetime() });

async function loadEditable(id: string) {
  const user = await requireUser();
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
  if (!appointment || !isEditable(appointment.status)) return null;
  const allowed = user.role === "admin" || appointment.userId === user.id;
  return allowed ? appointment : null;
}

export async function getRescheduleSlotsAction(input: z.infer<typeof slotsSchema>) {
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success) return [];
  const appointment = await loadEditable(parsed.data.id);
  if (!appointment) return [];
  const slots = await listRescheduleSlots(appointment, parsed.data.date);
  return slots.map((slot) => slot.toISOString());
}

export async function rescheduleAppointmentAction(input: z.infer<typeof rescheduleSchema>) {
  const parsed = rescheduleSchema.safeParse(input);
  if (!parsed.success) return fail("Некоректні дані");
  const appointment = await loadEditable(parsed.data.id);
  if (!appointment) return fail("Запис не можна перенести");

  const result = await rescheduleAppointment(appointment, parsed.data.date, parsed.data.startsAt);
  if (!result.ok) return result;
  await notifyWaitlist(appointment.masterId, appointment.startsAt);
  await notify(appointment.userId, "Запис перенесено", "Новий час очікує підтвердження.");
  revalidatePath("/dashboard", "layout");
  return result;
}
