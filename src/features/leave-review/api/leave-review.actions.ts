"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, reviews } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";

const schema = z.object({
  appointmentId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export async function leaveReviewAction(input: z.infer<typeof schema>) {
  const limited = await actionLimit("leaveReviewAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid rating" };

  const [appointment] = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, parsed.data.appointmentId), eq(appointments.userId, user.id)));

  if (!appointment || appointment.status !== "completed") {
    return { ok: false, error: "You can leave a review only after a visit" };
  }

  const existing = await db.select().from(reviews).where(eq(reviews.appointmentId, appointment.id));
  if (existing.length) return { ok: false, error: "The review has already been left" };

  await db.insert(reviews).values({
    id: randomUUID(),
    appointmentId: appointment.id,
    userId: user.id,
    masterId: appointment.masterId,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
