"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, services } from "@/shared/lib/db";
import { fail } from "@/shared/lib/action-result.types";
import { requireUser } from "@/shared/lib/auth/session.service";
import { applyDiscount, getUserLoyalty } from "@/entities/loyalty";
import { notify } from "@/entities/notification";
import { applyPromo, checkPromo, findPromoByCode } from "@/entities/promo";
import { bookAppointment, listSlotsFor } from "./booking.service";

const slotsSchema = z.object({
  masterId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const bookingSchema = slotsSchema.extend({
  startsAt: z.string().datetime(),
  notes: z.string().max(300).optional(),
  promoCode: z.string().max(20).optional(),
});

export async function getSlotsAction(input: z.infer<typeof slotsSchema>) {
  await requireUser();
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success) return [];
  const slots = await listSlotsFor(parsed.data);
  return slots.map((slot) => slot.toISOString());
}

export async function previewPromoAction(input: { code: string; serviceId: string }) {
  const user = await requireUser();
  const promo = await findPromoByCode(input.code);
  const check = checkPromo(promo);
  if (!promo || !check.ok) return { ok: false, error: check.ok ? "Промокод не знайдено" : check.error };
  const [service] = await db.select().from(services).where(eq(services.id, input.serviceId));
  if (!service) return { ok: false, error: "Оберіть послугу" };
  const { discountPercent } = await getUserLoyalty(user.id);
  return { ok: true, finalPrice: applyPromo(applyDiscount(service.price, discountPercent), promo) };
}

export async function createAppointmentAction(input: z.infer<typeof bookingSchema>) {
  const user = await requireUser();
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return fail("Некоректні дані запису");

  const result = await bookAppointment(user, parsed.data);
  if (!result.ok) return result;
  await notify(user.id, "Запис створено", "Очікуйте підтвердження від адміністратора.");
  revalidatePath("/dashboard", "layout");
  return result;
}
