import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import {
  actionLimits, appointments, auditLog, autoBookings, conversations, db, habitRewards, masters, masterSchedules, masterServices, messages, notifications,
  clientPackageCredits, clientPackages, orderItems, orders, packageItems, packages, partners, payments, products, promoCodes, reminderLog, services, user, walletTransactions,
} from "@/shared/models";
import { createPayment } from "@/entities/payment";
import { claimedGiftMilestones, getProduct } from "@/entities/shop";
import { addEntry, getBalance, listRemainders } from "@/entities/wallet";
import { bookAppointment } from "@/features/book-appointment/api/booking.service";
import { settlePayment } from "@/features/checkout/api/settle.service";
import { applyStatusChange } from "@/features/manage-appointment/api/status.service";
import { runAutoBooking } from "@/features/reminders/api/auto-booking.service";
import { deletionBlock, eraseAccountData } from "@/shared/services/auth/account-deletion.service";
import { returnBalance } from "@/features/return-balance";
import { grantPackage } from "@/entities/package";
import { cancelOrder, claimGift, placeOrder } from "@/features/shop/api/shop.service";

const tag = randomUUID().slice(0, 8);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ids = { master: `vr-m-${tag}`, service: `vr-s-${tag}`, partner: `vr-p-${tag}`, product: `vr-g-${tag}`, free: `vr-f-${tag}`, promo: `vr-c-${tag}`, pack: `vr-k-${tag}` };
const CODE = `VR${tag}`.toUpperCase();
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
  await db.insert(promoCodes).values({ id: ids.promo, code: CODE, kind: "percent", value: 10, maxUses: 1 });
  await db.insert(packages).values({ id: ids.pack, name: `K ${tag}`, price: 900, validDays: 30, supportDays: 5 });
  await db.insert(packageItems).values({ packageId: ids.pack, serviceId: ids.service, quantity: 1 });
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
  const owned = (await db.select({ id: clientPackages.id }).from(clientPackages).where(inArray(clientPackages.userId, users))).map((item) => item.id);
  if (owned.length) await db.delete(clientPackageCredits).where(inArray(clientPackageCredits.clientPackageId, owned));
  await db.delete(clientPackages).where(inArray(clientPackages.userId, users));
  await db.delete(packages).where(eq(packages.id, ids.pack));
  await db.delete(promoCodes).where(eq(promoCodes.id, ids.promo));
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

const usedCount = async () => (await db.select().from(promoCodes).where(eq(promoCodes.id, ids.promo)))[0].usedCount;

async function promoBooking(client: Awaited<ReturnType<typeof newUser>>, days: number, paymentMethod: "onsite" | "card" = "onsite") {
  const date = dateIn(days);

  return bookAppointment(client, { masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 13), promoCode: CODE, paymentMethod });
}

test("promo: a cancelled booking gives the use back once, another client can take it", async () => {
  const first = await newUser();
  const booked = await promoBooking(first, 8);
  assert.ok(booked.ok);
  assert.equal(await usedCount(), 1);
  const second = await newUser();
  assert.equal((await promoBooking(second, 9)).ok, false);

  const snapshot = await row(booked.appointmentId);
  await Promise.all([1, 2, 3].map(() => applyStatusChange(snapshot, "cancelled", { byOwner: true })));
  assert.equal(await usedCount(), 0);
  const taken = await promoBooking(second, 9);
  assert.ok(taken.ok);
  assert.equal(await usedCount(), 1);
  await applyStatusChange(await row(taken.appointmentId), "cancelled", { byOwner: false });
});

test("promo: a no-show does not give the use back, a cancelled prepayment does", async () => {
  const client = await newUser();
  const missed = await promoBooking(client, 10);
  assert.ok(missed.ok);
  const visitRow = await row(missed.appointmentId);
  await applyStatusChange(visitRow, "no_show", { byOwner: false, now: new Date(visitRow.startsAt.getTime() + HOUR) });
  assert.equal(await usedCount(), 1);
  await db.update(promoCodes).set({ usedCount: 0 }).where(eq(promoCodes.id, ids.promo));

  const unreliable = await newUser();
  for (let i = 1; i <= 3; i += 1) await visit(unreliable.id, new Date(Date.now() - i * 5 * DAY), { status: "no_show" });
  const booked = await promoBooking(unreliable, 11, "card");
  assert.ok(booked.ok);
  assert.equal(await usedCount(), 1);
  await settlePayment(await createPayment({ userId: unreliable.id, purpose: "appointment", amount: booked.price, refId: booked.appointmentId }), "cancelled");
  assert.equal(await usedCount(), 0);
});

test("account deletion is refused while there is money, debt, a paid visit, a package or an order", async () => {
  const rich = await newUser(37);
  assert.match((await deletionBlock(rich.id)) ?? "", /money left in your wallet/);
  await assert.rejects(eraseAccountData(rich.id), /money left in your wallet/);

  const debtor = await newUser(-500);
  assert.match((await deletionBlock(debtor.id)) ?? "", /debt/);

  const visitor = await newUser();
  const paid = await visit(visitor.id, new Date(Date.now() + 5 * DAY));
  assert.match((await deletionBlock(visitor.id)) ?? "", /paid visit/);
  await db.update(appointments).set({ status: "completed" }).where(eq(appointments.id, paid));
  assert.equal(await deletionBlock(visitor.id), null);

  const owner = await newUser();
  await db.transaction((tx) => grantPackage(tx, owner.id, ids.pack));
  assert.match((await deletionBlock(owner.id)) ?? "", /package/);

  const buyer = await newUser(100);
  assert.equal((await placeOrder(buyer.id, { productId: ids.product, quantity: 1, method: "wallet" })).ok, true);
  assert.equal(await getBalance(buyer.id), 0);
  assert.match((await deletionBlock(buyer.id)) ?? "", /shop order/);

  const payer = await newUser();
  const paymentId = await createPayment({ userId: payer.id, purpose: "topup", amount: 500 });
  await db.update(payments).set({ pageUrl: "https://pay.mbnk.biz/x" }).where(eq(payments.id, paymentId));
  assert.match((await deletionBlock(payer.id)) ?? "", /payment is still being processed/);
});

test("account deletion with a zero balance erases the data, cancels unpaid visits and returns the promo use", async () => {
  const client = await newUser();
  const booked = await promoBooking(client, 12);
  assert.ok(booked.ok);
  const unpaid = await createPayment({ userId: client.id, purpose: "topup", amount: 500 });
  const stock = (await getProduct(ids.product))!.stock;
  assert.equal((await placeOrder(client.id, { productId: ids.product, quantity: 1, method: "card" })).ok, true);
  assert.equal(await deletionBlock(client.id), null);
  await eraseAccountData(client.id);
  const saved = await row(booked.appointmentId);
  assert.deepEqual([saved.status, saved.clientName, saved.notes], ["cancelled", "Deleted client", null]);
  assert.ok(saved.cancelledAt);
  assert.equal(await usedCount(), 0);
  assert.equal((await getProduct(ids.product))!.stock, stock, "an unpaid order gives the stock back");
  assert.equal(await settlePayment(unpaid, "paid"), null, "a forgotten payment cannot be paid after the deletion");
});

test("the owner returns the remainder once, bonuses are written off and the account can be deleted", async () => {
  const client = await newUser(1000);
  await db.transaction((tx) => addEntry(tx, { userId: client.id, amount: 50, kind: "bonus", description: "test" }));
  const owner = { id: `vr-owner-${tag}`, name: "Owner", role: "admin" };
  const input = { userId: client.id, expected: 1050, paid: 1000, method: "cash" as const };
  const { items } = await listRemainders(owner.id, client.email);
  assert.deepEqual(items.map((item) => [item.userId, item.balance, item.bonus]), [[client.id, 1050, 50]]);

  const results = await Promise.all([returnBalance(owner, input), returnBalance(owner, input), returnBalance(owner, input)]);
  assert.equal(results.filter((result) => result.ok).length, 1, "three clicks pay out once");
  assert.equal(await getBalance(client.id), 0);
  const entries = await db.select().from(walletTransactions).where(eq(walletTransactions.userId, client.id));
  assert.deepEqual(entries.filter((entry) => entry.amount < 0).map((entry) => [entry.kind, entry.amount]).sort(), [["payout", -1000], ["writeoff", -50]]);
  const log = await db.select().from(auditLog).where(eq(auditLog.targetId, client.id));
  assert.deepEqual(log.filter((item) => item.action === "wallet.returned").map((item) => item.details), [{ balance: 1050, paid: 1000, writtenOff: 50, method: "cash" }]);
  assert.equal((await listRemainders(owner.id, client.email)).total, 0);
  assert.equal(await deletionBlock(client.id), null);
  await db.delete(auditLog).where(eq(auditLog.targetId, client.id));
});

test("the remainder is not returned for a changed balance, a wrong amount, an own wallet or by a client", async () => {
  const client = await newUser(300);
  const owner = { id: `vr-owner-${tag}`, name: "Owner", role: "admin" };
  const base = { userId: client.id, expected: 300, paid: 300, method: "cash" as const };

  for (const bad of [{ expected: 200, paid: 200 }, { paid: 301 }, { paid: -1 }, { paid: 0.5 }, { paid: Number.NaN }, { userId: "nobody" }]) {
    assert.equal((await returnBalance(owner, { ...base, ...bad })).ok, false);
  }

  assert.equal((await returnBalance({ ...owner, id: client.id }, base)).ok, false);
  session = client.id;
  const { returnBalanceAction } = await import("@/features/return-balance/api/return-balance.actions");
  await assert.rejects(returnBalanceAction(base), /not an admin/);
  assert.equal(await getBalance(client.id), 300);
  assert.equal((await listRemainders(owner.id, "%")).total, 0, "a wildcard is searched as plain text");
  const debtor = await newUser(-100);
  assert.equal((await returnBalance(owner, { ...base, userId: debtor.id, expected: -100, paid: 0 })).ok, false);
});

test("a refused booking does not use up the promo code", async () => {
  const poor = await newUser(10);
  const before = await usedCount();
  const date = dateIn(13);
  const request = { masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 9), promoCode: CODE };
  assert.equal((await bookAppointment(poor, { ...request, paymentMethod: "wallet" })).ok, false, "not enough money");
  assert.equal(await usedCount(), before);
  assert.equal(await getBalance(poor.id), 10);
  const booked = await bookAppointment(poor, { ...request, paymentMethod: "onsite" });
  assert.equal(booked.ok, true, "the code still works for the next attempt");
});
