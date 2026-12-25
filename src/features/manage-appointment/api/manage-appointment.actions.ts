"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, masters } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import { canChangeStatus } from "@/entities/appointment";
import { isMasterAway } from "@/entities/master";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";
import { applyStatusChange } from "@/features/manage-appointment/api/status.service";
import { REFERRAL_BONUS } from "@/shared/constants/gift.constants";
import { audit } from "@/entities/audit";
import type { ActionResult } from "@/shared/interfaces";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "confirmed", "completed", "cancelled", "no_show"]),
});

const MESSAGES = {
  confirmed: ["Booking confirmed", "We are waiting for you at the scheduled time."],
  completed: ["Visit completed", "Thank you! Leave a review in \"My bookings\"."],
  cancelled: ["Booking cancelled", "You can choose another time."],
  no_show: ["No-show recorded", ""],
  pending: ["Booking updated", ""],
} as const;

async function loadWithAccess(id: string, userId: string, role: string) {
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
  if (!appointment) return null;
  const isOwner = appointment.userId === userId;

  const isMaster =
    role === "staff" &&
    (await db.select({ id: masters.id }).from(masters).where(and(eq(masters.id, appointment.masterId), eq(masters.userId, userId))))
      .length > 0;

  return { appointment, isOwner, isMaster };
}

export async function updateStatusAction(input: z.infer<typeof schema>): Promise<ActionResult> {
  const limited = await actionLimit("updateStatusAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid status" };
  const { id, status } = parsed.data;
  const access = await loadWithAccess(id, user.id, user.role);
  if (!access) return { ok: false, error: "Booking not found" };
  const { appointment, isOwner, isMaster } = access;

  if (!canChangeStatus(appointment.status, status, { role: user.role, isOwner, isMaster })) {
    return { ok: false, error: "This action is not allowed" };
  }

  if (status === "confirmed" && (await isMasterAway(appointment.masterId, todayIso(appointment.startsAt)))) {
    return { ok: false, error: "The master is away on this day. Move the booking first." };
  }

  const result = await applyStatusChange(appointment, status, { byOwner: isOwner });
  if (!result.ok) return result;
  const note = result.note;

  await audit(user, status === "no_show" ? "appointment.no_show" : "appointment.status", { type: "appointment", id }, {
    from: appointment.status,
    to: status,
    byOwner: isOwner,
    note: note.trim(),
  });

  if ((user.role === "admin" || isMaster) && !isOwner) {
    const [title, body] = MESSAGES[status];
    await notify(appointment.userId, title, `${body}${note}`.trim());
  } else if (note) {
    await notify(appointment.userId, MESSAGES[status][0], note.trim());
  }

  if (result.referral) {
    const rows = [{ label: "Bonus", value: `${REFERRAL_BONUS} ₴` }];
    const options = { link: "/dashboard/wallet", linkLabel: "Open wallet", rows };
    await notify(appointment.userId, "Invitation bonus", "Thank you for your first visit! The bonus is already in your wallet.", options);
    if (result.referral.inviterId) await notify(result.referral.inviterId, "Your friend had the first visit", "Thank you for the recommendation! The bonus is already in your wallet.", options);
  }

  if (status === "cancelled") await notifyWaitlist(appointment.masterId, appointment.startsAt);
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}

export async function toggleLateArrivalAction(input: { id: string }): Promise<ActionResult> {
  const limited = await actionLimit("toggleLateArrivalAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const access = await loadWithAccess(input.id, user.id, user.role);
  if (!access) return { ok: false, error: "Booking not found" };
  if (!(user.role === "admin" || access.isMaster)) return { ok: false, error: "Not enough permissions" };
  if (access.appointment.status !== "completed") return { ok: false, error: "Only for completed visits" };
  await db.update(appointments).set({ arrivedLate: !access.appointment.arrivedLate }).where(eq(appointments.id, input.id));
  await audit(user, "appointment.late_arrival", { type: "appointment", id: input.id }, { arrivedLate: !access.appointment.arrivedLate });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
