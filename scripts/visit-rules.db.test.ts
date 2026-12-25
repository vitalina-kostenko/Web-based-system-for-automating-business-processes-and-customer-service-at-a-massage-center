import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import {
  actionLimits, appointments, auditLog, autoBookings, conversations, db, habitRewards, masters, masterSchedules, masterServices, messages, notifications,
  orderItems, orders, partners, payments, products, reminderLog, services, user, walletTransactions,
} from "@/shared/models";
import { createPayment } from "@/entities/payment";
import { claimedGiftMilestones, getProduct } from "@/entities/shop";
import { addEntry, getBalance } from "@/entities/wallet";
import { bookAppointment } from "@/features/book-appointment/api/booking.service";
import { settlePayment } from "@/features/checkout/api/settle.service";
import { applyStatusChange } from "@/features/manage-appointment/api/status.service";
import { runAutoBooking } from "@/features/reminders/api/auto-booking.service";
import { cancelOrder, claimGift, placeOrder } from "@/features/shop/api/shop.service";

const tag = randomUUID().slice(0, 8);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ids = { master: `vr-m-${tag}`, service: `vr-s-${tag}`, partner: `vr-p-${tag}`, product: `vr-g-${tag}`, free: `vr-f-${tag}` };
const users: string[] = [];
let session = "";

mock.module("next/cache", { namedExports: { revalidatePath: () => undefined } });

mock.module("@/shared/services/auth/session.service", {
  namedExports: {
    requireUser: async () => ({ id: session, name: "Test", email: "t@test.local", role: "client" }),
    requireAdmin: async () => { throw new Error("not an admin"); },
    getSessionUser: async () => ({ id: session, name: "Test", email: "t@test.local", role: "client" }),
  },
});

const row = async (id: string) => (await db.select().from(appointments).where(eq(appointments.id, id)))[0];
const dateIn = (days: number) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10);
const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`).toISOString();

async function newUser(balance = 0) {
  const id = `vr-${tag}-${users.length}`;
  users.push(id);
  await db.insert(user).values({ id, name: "Rules", email: `${id}@test.local`, createdAt: new Date(Date.now() - 90 * DAY) });
  if (balance) await db.transaction((tx) => addEntry(tx, { userId: id, amount: balance, kind: "topup", description: "test" }));

  return { id, name: "Rules", email: `${id}@test.local` };
}

async function visit(userId: string, startsAt: Date, extra: Partial<typeof appointments.$inferInsert> = {}) {
  const id = randomUUID();
  await db.insert(appointments).values({
    id, userId, clientName: "x", clientEmail: "x@test.local", serviceId: ids.service, masterId: ids.master, startsAt,
    endsAt: new Date(startsAt.getTime() + HOUR), price: 1000, status: "confirmed", paymentStatus: "paid", paymentMethod: "card", ...extra,
  });

  return id;
}

before(async () => {
  await db.insert(services).values({ id: ids.service, name: `S ${tag}`, durationMin: 60, price: 1000 });
  await db.insert(masters).values({ id: ids.master, name: `M ${tag}`, specialty: "t" });
  await db.insert(masterServices).values({ masterId: ids.master, serviceId: ids.service });
  await db.insert(masterSchedules).values(Array.from({ length: 7 }, (_, weekday) => ({ masterId: ids.master, weekday, startMin: 480, endMin: 1200 })));
  await db.insert(partners).values({ id: ids.partner, name: `P ${tag}` });
  await db.insert(products).values([
    { id: ids.product, partnerId: ids.partner, name: `G ${tag}`, category: "oil", price: 100, stock: 5, giftable: true },
    { id: ids.free, partnerId: ids.partner, name: `F ${tag}`, category: "oil", price: 0, stock: 5 },
  ]);
});

after(async () => {
  const mine = (await db.select({ id: orders.id }).from(orders).where(inArray(orders.userId, users))).map((item) => item.id);
  if (mine.length) await db.delete(orderItems).where(inArray(orderItems.orderId, mine));
  await db.delete(conversations).where(inArray(conversations.clientId, users));
  for (const table of [orders, walletTransactions, notifications, payments, appointments, habitRewards, autoBookings]) await db.delete(table).where(inArray(table.userId, users));
  await db.delete(auditLog).where(inArray(auditLog.actorId, users));
  await db.delete(reminderLog).where(like(reminderLog.key, `%${tag}%`));
  await db.delete(actionLimits).where(like(actionLimits.key, `%${tag}%`));
  await db.delete(products).where(eq(products.partnerId, ids.partner));
  await db.delete(partners).where(eq(partners.id, ids.partner));
  await db.delete(masterSchedules).where(eq(masterSchedules.masterId, ids.master));
  await db.delete(masterServices).where(eq(masterServices.masterId, ids.master));
  await db.delete(masters).where(eq(masters.id, ids.master));
  await db.delete(services).where(eq(services.id, ids.service));
  await db.delete(user).where(inArray(user.id, users));
});

test("a client cannot take the money back after the visit has started, the centre still can", async () => {
  const client = await newUser();
  const id = await visit(client.id, new Date(Date.now() - 2 * HOUR));
  assert.equal((await applyStatusChange(await row(id), "cancelled", { byOwner: true })).ok, false);
  assert.equal(await getBalance(client.id), 0);
  assert.equal((await row(id)).status, "confirmed");
  assert.equal((await applyStatusChange(await row(id), "cancelled", { byOwner: false })).ok, true);
  assert.equal(await getBalance(client.id), 1000);
});

test("a client cannot move a visit that has already started", async () => {
  const client = await newUser();
  session = client.id;
  const id = await visit(client.id, new Date(Date.now() - 2 * HOUR));
  const { rescheduleAppointmentAction, getRescheduleSlotsAction } = await import("@/features/reschedule-appointment/api/reschedule-appointment.actions");
  const date = dateIn(4);
  assert.deepEqual(await getRescheduleSlotsAction({ id, date }), []);
  assert.equal((await rescheduleAppointmentAction({ id, date, startsAt: at(date, 10) })).ok, false);
});

test("prepayment cannot be skipped: an unpaid card booking of an unreliable client is cancelled", async () => {
  const client = await newUser();
  for (let i = 1; i <= 3; i += 1) await visit(client.id, new Date(Date.now() - i * 5 * DAY), { status: "no_show", paymentStatus: "paid" });
  const date = dateIn(5);
  const request = { masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 9) };
  assert.equal((await bookAppointment(client, { ...request, paymentMethod: "onsite" })).ok, false);
  const booked = await bookAppointment(client, { ...request, paymentMethod: "card" });
  assert.ok(booked.ok);
  const paymentId = await createPayment({ userId: client.id, purpose: "appointment", amount: 1000, refId: booked.appointmentId });
  await settlePayment(paymentId, "cancelled");
  assert.equal((await row(booked.appointmentId)).status, "cancelled");
});

test("an unpaid card booking of an ordinary client stays, it can be paid at the centre", async () => {
  const client = await newUser();
  const date = dateIn(6);
  const booked = await bookAppointment(client, { masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 9), paymentMethod: "card" });
  assert.ok(booked.ok);
  await settlePayment(await createPayment({ userId: client.id, purpose: "appointment", amount: 1000, refId: booked.appointmentId }), "failed");
  assert.equal((await row(booked.appointmentId)).status, "pending");
});

test("auto-booking started twice at once books and charges once", async () => {
  const client = await newUser(5000);
  const [auto] = await db.insert(autoBookings).values({ userId: client.id, serviceId: ids.service, masterId: ids.master, everyDays: 14, timeOfDay: "11:00", nextDate: dateIn(2), enabled: true }).returning();
  const results = await Promise.all([runAutoBooking(auto), runAutoBooking(auto), runAutoBooking(auto)]);
  assert.equal(results.filter((result) => result.status === "booked").length, 1);
  assert.equal(await getBalance(client.id), 4000);
});

test("a cancelled gift can be chosen again, but only one is given", async () => {
  const client = await newUser();
  await db.insert(habitRewards).values({ userId: client.id, milestone: 30, amount: 1 });
  const first = await claimGift(client.id, { milestone: 30, productId: ids.product });
  assert.ok(first.ok);
  await cancelOrder(client.id, first.orderId);
  assert.deepEqual(await claimedGiftMilestones(client.id), []);
  const again = await Promise.all([1, 2, 3].map(() => claimGift(client.id, { milestone: 30, productId: ids.product })));
  assert.equal(again.filter((result) => result.ok).length, 1);
  assert.equal((await getProduct(ids.product))?.stock, 4);
  assert.equal(await getBalance(client.id), 0);
});

test("a card order does not hold the stock when the payment cannot be created", async () => {
  const client = await newUser();
  process.env.PAYMENT_PROVIDER = "broken";
  const stock = (await getProduct(ids.product))!.stock;

  try {
    const result = await placeOrder(client.id, { productId: ids.product, quantity: 1, method: "card" }).catch(() => ({ ok: false as const }));
    assert.equal(result.ok, false);
  } finally {
    delete process.env.PAYMENT_PROVIDER;
  }

  assert.equal((await getProduct(ids.product))!.stock, stock);
  assert.equal((await db.select().from(orders).where(eq(orders.userId, client.id))).length, 0);
});

test("a free product by card is ordered without a payment page", async () => {
  const client = await newUser();
  const result = await placeOrder(client.id, { productId: ids.free, quantity: 1, method: "card" });
  assert.ok(result.ok);
  assert.equal(result.redirect, undefined);
  const [order] = await db.select().from(orders).where(eq(orders.userId, client.id));
  assert.equal(order.status, "paid");
});

test("promo codes cannot be guessed without a limit", async () => {
  session = (await newUser()).id;
  const { previewPromoAction } = await import("@/features/book-appointment/api/book-appointment.actions");
  const results = [];
  for (let i = 0; i < 25; i += 1) results.push(await previewPromoAction({ code: `GUESS${i}`, serviceId: ids.service }));
  assert.ok(results.filter((result) => /Too many/.test(result.error ?? "")).length >= 5);
});

test("a booking by card is not created when card payment is switched off", async () => {
  const client = await newUser();
  session = client.id;
  const { createAppointmentAction } = await import("@/features/book-appointment/api/book-appointment.actions");
  const date = dateIn(7);
  process.env.PAYMENT_PROVIDER = "broken";

  try {
    const result = await createAppointmentAction({ masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 9), paymentMethod: "card" }).catch(() => ({ ok: false as const }));
    assert.equal(result.ok, false);
  } finally {
    delete process.env.PAYMENT_PROVIDER;
  }

  assert.equal((await db.select().from(appointments).where(eq(appointments.userId, client.id))).length, 0);
});

test("one unreadable message does not break the dashboard, the data export hides the payment seal", async () => {
  const client = await newUser();
  const conversationId = randomUUID();
  await db.insert(conversations).values({ id: conversationId, clientId: client.id, kind: "support", lastMessageAt: new Date() });
  await db.insert(messages).values({ id: randomUUID(), conversationId, senderId: "p", senderRole: "support", senderName: "P", body: "enc:v2:lost:broken:data" });
  const { listInbox } = await import("@/entities/chat");
  const inbox = await listInbox({ id: client.id, role: "client" });
  assert.deepEqual([inbox.length, inbox[0].unread, inbox[0].lastText], [1, 1, ""]);

  await createPayment({ userId: client.id, purpose: "topup", amount: 500 });
  const { buildPersonalExport } = await import("@/features/manage-account/api/export.service");
  const [payment] = (await buildPersonalExport(client.id)).payments;
  assert.equal(payment.amount, 500);
  assert.equal("seal" in payment, false);
});
