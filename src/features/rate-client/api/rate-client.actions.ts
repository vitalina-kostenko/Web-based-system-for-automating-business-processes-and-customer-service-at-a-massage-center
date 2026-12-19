"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, masters } from "@/shared/lib/db";
import { requireUser } from "@/shared/lib/auth/session.service";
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

/** Майстер оцінює клієнта після завершеного візиту або неявки. Адміністратор може за будь-якого майстра. */
export async function rateClientAction(input: z.infer<typeof schema>) {
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Оцініть усі три критерії від 1 до 5" };
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, parsed.data.appointmentId));
  if (!appointment) return { ok: false as const, error: "Запис не знайдено" };
  const isMaster =
    user.role === "staff" &&
    (await db.select({ id: masters.id }).from(masters).where(and(eq(masters.id, appointment.masterId), eq(masters.userId, user.id)))).length > 0;
  if (!(isMaster || user.role === "admin")) return { ok: false as const, error: "Оцінити може лише майстер цього візиту" };
  if (appointment.status !== "completed" && appointment.status !== "no_show") {
    return { ok: false as const, error: "Оцінка доступна після візиту" };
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
