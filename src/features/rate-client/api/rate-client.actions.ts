"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, masters } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import { clientRatingTags, saveClientRating } from "@/entities/client-rating";
import { audit } from "@/entities/audit";

const score = z.number().int().min(1).max(5);

const schema = z.object({
  appointmentId: z.string().min(1),
  punctuality: score,
  politeness: score,
  followsAdvice: score,
  tags: z.array(z.enum(clientRatingTags)).max(5),
});

export async function rateClientAction(input: z.infer<typeof schema>) {
  const limited = await actionLimit("rateClientAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Rate all three criteria from 1 to 5" };
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, parsed.data.appointmentId));
  if (!appointment) return { ok: false as const, error: "Booking not found" };

  const isMaster =
    user.role === "staff" &&
    (await db.select({ id: masters.id }).from(masters).where(and(eq(masters.id, appointment.masterId), eq(masters.userId, user.id)))).length > 0;

  if (!(isMaster || user.role === "admin")) return { ok: false as const, error: "Only the master of this visit can rate" };

  if (appointment.status !== "completed" && appointment.status !== "no_show") {
    return { ok: false as const, error: "Rating is available after the visit" };
  }

  await saveClientRating({
    appointmentId: appointment.id,
    clientId: appointment.userId,
    masterId: appointment.masterId,
    raterId: user.id,
    punctuality: parsed.data.punctuality,
    politeness: parsed.data.politeness,
    followsAdvice: parsed.data.followsAdvice,
    tags: [...new Set(parsed.data.tags)],
  });

  await audit(user, "client.rate", { type: "appointment", id: appointment.id }, { punctuality: parsed.data.punctuality, politeness: parsed.data.politeness, followsAdvice: parsed.data.followsAdvice, tags: parsed.data.tags.join(",") });
  revalidatePath("/dashboard", "layout");

  return { ok: true as const };
}
