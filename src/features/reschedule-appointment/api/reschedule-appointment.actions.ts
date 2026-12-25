"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, masters } from "@/shared/models";
import { fail } from "@/shared/interfaces";
import { requireUser } from "@/shared/services/auth/session.service";
import { getAppointmentView, isEditable, listRescheduleSlots, rescheduleAppointment, rescheduleNotice } from "@/entities/appointment";
import { listReplacements, replaceMaster } from "@/features/reschedule-appointment/api/replace-master.service";
import { audit } from "@/shared/services/audit/audit.service";
import { formatDateTime } from "@/shared/utils/format.util";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";

const slotsSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const rescheduleSchema = slotsSchema.extend({ startsAt: z.string().datetime() });

async function loadEditable(id: string) {
  const user = await requireUser();
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
  if (!appointment || !isEditable(appointment.status)) return null;
  if (user.role === "admin") return appointment;
  if (appointment.userId === user.id) return appointment.startsAt > new Date() ? appointment : null;
  if (user.role !== "staff") return null;

  const own = await db
    .select({ id: masters.id })
    .from(masters)
    .where(and(eq(masters.id, appointment.masterId), eq(masters.userId, user.id)));

  return own.length ? appointment : null;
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
  const limited = await actionLimit("rescheduleAppointmentAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const parsed = rescheduleSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid data");
  const appointment = await loadEditable(parsed.data.id);
  if (!appointment) return fail("The booking cannot be rescheduled");

  const before = await getAppointmentView(appointment.id);
  const result = await rescheduleAppointment(appointment, parsed.data.date, parsed.data.startsAt);
  if (!result.ok) return result;
  await notifyWaitlist(appointment.masterId, appointment.startsAt);

  const notice = rescheduleNotice(
    { serviceName: before?.serviceName ?? "Visit", masterName: before?.masterName ?? "", startsAt: appointment.startsAt },
    new Date(parsed.data.startsAt),
  );

  await notify(appointment.userId, notice.title, notice.body, { link: "/dashboard/appointments", linkLabel: "My bookings", rows: notice.rows });
  revalidatePath("/dashboard", "layout");

  return result;
}

export async function getReplacementsAction(input: { id: string }) {
  const parsed = z.string().min(1).max(100).safeParse(input.id);
  if (!parsed.success) return [];
  const appointment = await loadEditable(parsed.data);

  return appointment ? listReplacements(appointment) : [];
}

export async function replaceMasterAction(input: { id: string; masterId: string }) {
  const limited = await actionLimit("replaceMasterAction", 20, 60);
  if (limited) return fail(limited);
  const user = await requireUser();
  const parsed = z.object({ id: z.string().min(1).max(100), masterId: z.string().min(1).max(100) }).safeParse(input);
  if (!parsed.success) return fail("Invalid data");
  const appointment = await loadEditable(parsed.data.id);
  if (!appointment) return fail("The booking cannot be rescheduled");
  const result = await replaceMaster(appointment, parsed.data.masterId);
  if (!result.ok) return result;
  await audit(user, "appointment.master_changed", { type: "appointment", id: appointment.id }, { from: appointment.masterId, to: parsed.data.masterId });

  const rows = [
    { label: "Master", value: result.masterName },
    { label: "Date and time", value: formatDateTime(appointment.startsAt) },
  ];

  await notify(appointment.userId, "Another master will see you", "The time and the price have not changed. Wait for confirmation.", { link: "/dashboard/appointments", linkLabel: "My bookings", rows });
  if (result.masterUserId) await notify(result.masterUserId, "New booking", "A booking was moved to you from a master who is away.", { link: "/dashboard/staff/appointments", linkLabel: "My sessions", rows });
  revalidatePath("/dashboard", "layout");

  return { ok: true as const };
}
