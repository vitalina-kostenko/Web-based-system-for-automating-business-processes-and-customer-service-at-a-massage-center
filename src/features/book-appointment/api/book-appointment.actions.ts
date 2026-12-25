"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/shared/services/auth/session.service";
import { applyDiscount, getUserLoyalty } from "@/entities/loyalty";
import { getMasterById } from "@/entities/master";
import { notify } from "@/entities/notification";
import { applyPromo, checkPromo, findPromoByCode } from "@/entities/promo";
import { canPayByCard, createPayment } from "@/entities/payment";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { bookAppointment, listAvailableDays, listSlotsFor, loadBookableService } from "@/features/book-appointment/api/booking.service";

const slotsSchema = z.object({
  masterId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const bookingSchema = slotsSchema.extend({
  startsAt: z.string().datetime(),
  notes: z.string().max(300).optional(),
  promoCode: z.string().max(20).optional(),
  paymentMethod: z.enum(["onsite", "wallet", "card", "package"]).default("onsite"),
});

const promoPreviewSchema = z.object({
  code: z.string().trim().min(1).max(20),
  serviceId: z.string().min(1),
});

export async function getSlotsAction(input: z.infer<typeof slotsSchema>) {
  await requireUser();
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success) return [];
  const slots = await listSlotsFor(parsed.data);

  return slots.map((slot) => slot.toISOString());
}

export async function getAvailableDaysAction(input: { masterId: string; serviceId: string }) {
  await requireUser();
  const parsed = slotsSchema.omit({ date: true }).safeParse(input);
  if (!parsed.success) return [];

  return listAvailableDays(parsed.data);
}

export async function previewPromoAction(input: z.infer<typeof promoPreviewSchema>) {
  const user = await requireUser();
  const limit = await rateLimit(`promo:${user.id}`, 15, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = promoPreviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a promo code and choose a service" };
  const promo = await findPromoByCode(parsed.data.code);
  const check = checkPromo(promo);
  if (!promo || !check.ok) return { ok: false, error: check.ok ? "Promo code not found" : check.error };
  const service = await loadBookableService(parsed.data.serviceId);
  if (!service) return { ok: false, error: "Choose a service" };
  const { discountPercent } = await getUserLoyalty(user.id);

  return { ok: true, finalPrice: applyPromo(applyDiscount(service.price, discountPercent), promo) };
}

export async function createAppointmentAction(input: z.input<typeof bookingSchema>) {
  const user = await requireUser();
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid booking data" };
  const limit = await rateLimit(`book:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false as const, error: limitMessage(limit) };

  if (parsed.data.paymentMethod === "card" && !canPayByCard()) {
    return { ok: false as const, error: "Card payment is temporarily unavailable. Try again later." };
  }

  const result = await bookAppointment(user, parsed.data);
  if (!result.ok) return result;
  await notify(user.id, "Booking created", "Wait for confirmation from the master or an administrator.");
  const master = await getMasterById(parsed.data.masterId);

  if (master?.userId && master.userId !== user.id) {
    await notify(master.userId, "New booking", `${user.name} booked ${parsed.data.date}.`);
  }

  revalidatePath("/dashboard", "layout");

  if (result.method === "card" && result.price > 0) {
    const paymentId = await createPayment({ userId: user.id, purpose: "appointment", amount: result.price, refId: result.appointmentId });

    return { ok: true as const, redirect: `/dashboard/pay/${paymentId}` };
  }

  return { ok: true as const, redirect: "/dashboard/appointments" };
}
