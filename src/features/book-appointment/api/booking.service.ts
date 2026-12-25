import { randomUUID } from "node:crypto";
import { and, count, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { appointments, db, masters, masterServices, promoCodes, services, type DbExecutor } from "@/shared/models";
import { encryptField } from "@/shared/services/crypto/field-crypto.util";
import {
  computeReliability,
  findFreeSlots,
  isFreeFirstVisit,
  isSlotFree,
  listAppointments,
  paymentOptions,
  withMasterLock,
  type PaymentMethod,
} from "@/entities/appointment";
import { chargeWallet, getBalance, lockWallet } from "@/entities/wallet";
import { packageCreditsByService, spendCredit } from "@/entities/package";
import { applyDiscount, getUserLoyalty } from "@/entities/loyalty";
import { applyPromo, checkPromo, findPromoByCode } from "@/entities/promo";
import type { ActionResult } from "@/shared/interfaces";

export const MAX_ACTIVE_BOOKINGS = 3;

async function countActiveUpcoming(userId: string, executor: DbExecutor) {
  const [row] = await executor
    .select({ total: count() })
    .from(appointments)
    .where(and(eq(appointments.userId, userId), ne(appointments.status, "cancelled"), gt(appointments.startsAt, new Date())));

  return row?.total ?? 0;
}

// interface
export interface IBookingUser { id: string; name: string; email: string }

export interface IBookingRequest {
  masterId: string;
  serviceId: string;
  date: string;
  startsAt: string;
  notes?: string;
  promoCode?: string;
  paymentMethod?: PaymentMethod;
}

export type BookingResult = ActionResult<{ appointmentId: string; price: number; method: PaymentMethod }>;

class BookingRefused extends Error {
  constructor(readonly result: BookingResult) {
    super("The booking was refused");
  }
}

const bookingFail = (error: string): BookingResult => ({ ok: false, error });

export async function loadBookableService(serviceId: string, executor: DbExecutor = db) {
  const [service] = await executor.select().from(services).where(eq(services.id, serviceId));

  return service?.active ? service : null;
}

export async function listSlotsFor(request: Pick<IBookingRequest, "masterId" | "serviceId" | "date">) {
  const service = await loadBookableService(request.serviceId);
  if (!service) return [];

  return findFreeSlots({ masterId: request.masterId, date: request.date, durationMin: service.durationMin });
}

const AVAILABILITY_DAYS = 21;

export async function listAvailableDays(request: Pick<IBookingRequest, "masterId" | "serviceId">) {
  const service = await loadBookableService(request.serviceId);
  if (!service) return [];
  const start = new Date();

  const dates = Array.from({ length: AVAILABILITY_DAYS }, (_, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);

    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  });

  const counts = await Promise.all(
    dates.map(async (date) => ({
      date,
      free: (await findFreeSlots({ masterId: request.masterId, date, durationMin: service.durationMin })).length,
    })),
  );

  return counts;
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

export async function bookAppointment(user: IBookingUser, request: IBookingRequest): Promise<BookingResult> {
  const [master] = await db.select().from(masters).where(eq(masters.id, request.masterId));
  if (!master?.active) return bookingFail("Master not found");

  const [link] = await db
    .select()
    .from(masterServices)
    .where(and(eq(masterServices.masterId, request.masterId), eq(masterServices.serviceId, request.serviceId)));

  if (!link) return bookingFail("This master does not offer this service");

  const { discountPercent } = await getUserLoyalty(user.id);
  const promo = request.promoCode ? await findPromoByCode(request.promoCode) : undefined;

  if (request.promoCode) {
    const check = checkPromo(promo);
    if (!promo || !check.ok) return bookingFail(check.ok ? "Promo code not found" : check.error);
  }

  const start = new Date(request.startsAt);
  const method: PaymentMethod = request.paymentMethod ?? "onsite";
  const credits = await packageCreditsByService(user.id);

  const book = async (tx: DbExecutor): Promise<BookingResult> => {
    await lockWallet(tx, user.id);

    if ((await countActiveUpcoming(user.id, tx)) >= MAX_ACTIVE_BOOKINGS) {
      return bookingFail(`You can have at most ${MAX_ACTIVE_BOOKINGS} upcoming bookings. Cancel one or wait until the visit.`);
    }

    const history = await listAppointments({ userId: user.id }, tx);
    const reliability = computeReliability(history);
    const service = await loadBookableService(request.serviceId, tx);
    if (!service) return bookingFail("Service not found");

    const slots = await findFreeSlots(
      { masterId: request.masterId, date: request.date, durationMin: service.durationMin },
      tx,
    );

    if (!isSlotFree(slots, start)) return bookingFail("This time is already taken, choose another");

    const previous = history.filter((h) => h.serviceId === service.id && h.status !== "cancelled").length;
    const freeFirst = isFreeFirstVisit(service.tags, previous);
    let price = freeFirst ? 0 : applyDiscount(service.price, discountPercent);
    let promoDiscount = 0;
    const promoApplied = Boolean(promo && !freeFirst && method !== "package");

    if (promo && promoApplied) {
      if (!(await claimPromo(promo.id, tx))) return bookingFail("Usage limit reached");
      const beforePromo = price;
      price = applyPromo(price, promo);
      promoDiscount = beforePromo - price;
    }

    const option = paymentOptions({
      price,
      walletBalance: await getBalance(user.id, tx),
      packageCredits: credits[service.id] ?? 0,
      tier: reliability.tier,
    }).find((o) => o.method === method);

    if (!option?.available) return bookingFail(option?.reason ?? "Payment method unavailable");

    const id = randomUUID();
    let paymentStatus: "unpaid" | "paid" = price === 0 ? "paid" : "unpaid";
    let clientPackageId: string | null = null;

    if (method === "wallet" && price > 0) {
      const charge = await chargeWallet(tx, {
        userId: user.id,
        amount: price,
        kind: "payment",
        description: `Payment: ${service.name}`,
        appointmentId: id,
      });

      if (!charge.ok) return charge;
      paymentStatus = "paid";
    }

    if (method === "package") {
      clientPackageId = await spendCredit(tx, user.id, service.id);
      if (!clientPackageId) return bookingFail("No free sessions left in the package");
      paymentStatus = "paid";
    }

    await tx.insert(appointments).values({
      id,
      paymentStatus,
      paymentMethod: method,
      clientPackageId,
      userId: user.id,
      clientName: user.name,
      clientEmail: user.email,
      serviceId: request.serviceId,
      masterId: request.masterId,
      startsAt: start,
      endsAt: new Date(start.getTime() + service.durationMin * 60_000),
      price,
      discountPercent,
      promoCode: promoApplied ? promo?.code : undefined,
      promoDiscount,
      notes: encryptField(request.notes, "appointment.notes"),
    });

    return { ok: true, appointmentId: id, price, method };
  };

  return withMasterLock(request.masterId, async (tx) => {
    const result = await book(tx);
    if (!result.ok) throw new BookingRefused(result);

    return result;
  }).catch((error: unknown) => {
    if (error instanceof BookingRefused) return error.result;
    throw error;
  });
}
