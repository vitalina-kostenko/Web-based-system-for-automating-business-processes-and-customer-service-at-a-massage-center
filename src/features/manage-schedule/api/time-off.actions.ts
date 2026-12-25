"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { findFreeSlots } from "@/entities/appointment";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";
import { addTimeOff, removeTimeOff } from "@/features/manage-schedule/api/time-off.service";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatDateTime } from "@/shared/utils/format.util";
import type { ActionResult } from "@/shared/interfaces";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schema = z.object({ masterId: z.string().min(1).max(100), from: date, to: date, reason: z.enum(["vacation", "sick", "other"]) });

async function inviteWaiting(masterId: string, date: string) {
  const slots = await findFreeSlots({ masterId, date, durationMin: 30 });
  if (slots.length) await notifyWaitlist(masterId, new Date(`${date}T12:00:00`));
}

export async function addTimeOffAction(input: z.infer<typeof schema>): Promise<ActionResult<{ affected: number }>> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose the first and the last day" };
  const result = await addTimeOff(admin, parsed.data);
  if (!result.ok) return result;

  const letters = result.affected.map((visit) =>
    notify(visit.userId, "Your master will be away", "The master cannot see you on this day. Choose another time or another master, or cancel the booking: paid money comes back in full.", {
      link: "/dashboard/appointments",
      linkLabel: "My bookings",
      rows: [
        { label: "Service", value: visit.serviceName },
        { label: "Master", value: result.masterName },
        { label: "Date and time", value: formatDateTime(visit.startsAt) },
      ],
    }),
  );

  if (result.masterUserId) {
    letters.push(notify(result.masterUserId, "Days off added to your schedule", "New bookings for these days are closed.", { rows: [{ label: "Days", value: `${parsed.data.from} - ${parsed.data.to}` }] }));
  }

  await Promise.allSettled(letters);
  revalidatePath("/dashboard", "layout");

  return { ok: true, affected: result.affected.length };
}

export async function removeTimeOffAction(input: { id: string }): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = z.string().min(1).max(100).safeParse(input.id);
  if (!id.success) return { ok: false, error: "Invalid data" };
  const result = await removeTimeOff(admin, id.data);
  if (!result.ok) return result;

  await Promise.allSettled([
    ...result.waiting.map((visit) =>
      notify(visit.userId, "Your master is available again", "The master works on this day after all. Your booking stays as it was, you do not need to do anything.", {
        link: "/dashboard/appointments",
        linkLabel: "My bookings",
        rows: [
          { label: "Service", value: visit.serviceName },
          { label: "Master", value: result.masterName },
          { label: "Date and time", value: formatDateTime(visit.startsAt) },
        ],
      }),
    ),
    ...result.waitlistDates.map((date) => inviteWaiting(result.masterId, date)),
  ]);

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
