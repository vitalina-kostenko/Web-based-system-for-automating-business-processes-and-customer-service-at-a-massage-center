import { randomUUID } from "node:crypto";
import { and, count, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { appointments, db, masters, masterServices, promoCodes, services, type DbExecutor } from "@/shared/lib/db";
import { fail, type ActionResult } from "@/shared/lib/action-result.types";
import { encryptField } from "@/shared/lib/crypto/field-crypto";
import { findFreeSlots, isSlotFree, withMasterLock } from "@/entities/appointment";
import { applyDiscount, getUserLoyalty } from "@/entities/loyalty";
import { applyPromo, checkPromo, findPromoByCode } from "@/entities/promo";

/** Захист від спаму записами: стільки майбутніх активних записів може мати один клієнт. */
export const MAX_ACTIVE_BOOKINGS = 3;

async function countActiveUpcoming(userId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(appointments)
    .where(and(eq(appointments.userId, userId), ne(appointments.status, "cancelled"), gt(appointments.startsAt, new Date())));
  return row?.total ?? 0;
}

// interface
export type BookingUser = { id: string; name: string; email: string };

export type BookingRequest = {
  masterId: string;
  serviceId: string;
  date: string;
  startsAt: string;
  notes?: string;
  promoCode?: string;
};

export async function loadBookableService(serviceId: string, executor: DbExecutor = db) {
  const [service] = await executor.select().from(services).where(eq(services.id, serviceId));
  return service?.active ? service : null;
}

export async function listSlotsFor(request: Pick<BookingRequest, "masterId" | "serviceId" | "date">) {
  const service = await loadBookableService(request.serviceId);
  if (!service) return [];
  return findFreeSlots({ masterId: request.masterId, date: request.date, durationMin: service.durationMin });
}

async function claimPromo(promoId: string, executor: DbExecutor) {
  const [claimed] = await executor
    .update(promoCodes)
    .set({ usedCount: sql`${promoCodes.usedCount} + 1` })
    .where(
      and(
        eq(promoCodes.id, promoId),
        eq(promoCodes.active, true),
        or(isNull(promoCodes.maxUses), sql`${promoCodes.usedCount} < ${promoCodes.maxUses}`),
      ),
    )
    .returning({ id: promoCodes.id });
  return Boolean(claimed);
}

export async function bookAppointment(user: BookingUser, request: BookingRequest): Promise<ActionResult> {
  const [master] = await db.select().from(masters).where(eq(masters.id, request.masterId));
  if (!master?.active) return fail("Майстра не знайдено");

  const [link] = await db
    .select()
    .from(masterServices)
    .where(and(eq(masterServices.masterId, request.masterId), eq(masterServices.serviceId, request.serviceId)));
  if (!link) return fail("Майстер не надає цю послугу");

  const { discountPercent } = await getUserLoyalty(user.id);
  const promo = request.promoCode ? await findPromoByCode(request.promoCode) : undefined;
  if (request.promoCode) {
    const check = checkPromo(promo);
    if (!promo || !check.ok) return fail(check.ok ? "Промокод не знайдено" : check.error);
  }

  const start = new Date(request.startsAt);
  const active = await countActiveUpcoming(user.id);
  if (active >= MAX_ACTIVE_BOOKINGS) {
    return fail(`Можна мати не більше ${MAX_ACTIVE_BOOKINGS} майбутніх записів. Скасуйте один або дочекайтесь візиту.`);
  }
  return withMasterLock(request.masterId, async (tx) => {
    const service = await loadBookableService(request.serviceId, tx);
    if (!service) return fail("Послугу не знайдено");

    const slots = await findFreeSlots(
      { masterId: request.masterId, date: request.date, durationMin: service.durationMin },
      tx,
    );
    if (!isSlotFree(slots, start)) return fail("Цей час вже зайнятий, оберіть інший");

    let price = applyDiscount(service.price, discountPercent);
    if (promo) {
      if (!(await claimPromo(promo.id, tx))) return fail("Ліміт використань вичерпано");
      price = applyPromo(price, promo);
    }

    await tx.insert(appointments).values({
      id: randomUUID(),
      userId: user.id,
      clientName: user.name,
      clientEmail: user.email,
      serviceId: request.serviceId,
      masterId: request.masterId,
      startsAt: start,
      endsAt: new Date(start.getTime() + service.durationMin * 60_000),
      price,
      discountPercent,
      promoCode: promo?.code,
      notes: encryptField(request.notes),
    });
    return { ok: true } as ActionResult;
  });
}
