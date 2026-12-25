import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import {
  appointments, auditLog, clientPackageCredits, clientPackages, db, masters, masterSchedules, masterServices, notifications,
  packageItems, packages, payments, services, subscriptions, user, walletTransactions,
} from "@/shared/models";
import { getSupportAccess } from "@/entities/chat";
import { grantPackage } from "@/entities/package";
import { createPayment } from "@/entities/payment";
import { getBalance } from "@/entities/wallet";
import { bookAppointment, MAX_ACTIVE_BOOKINGS } from "@/features/book-appointment/api/booking.service";
import { settlePayment } from "@/features/checkout/api/settle.service";
import { applyStatusChange } from "@/features/manage-appointment/api/status.service";
import { cancelPackageWithRefund } from "@/features/purchase/api/cancel-package.service";
import { FREE_FIRST_TAG } from "@/entities/appointment/lib/payment-rules.util";
import { SUPPORT_DAYS, SUPPORT_PRICE } from "@/shared/constants/wellness.constants";

const tag = randomUUID().slice(0, 8);
const DAY = 86_400_000;
const PRICE = 1000;
const masterIds = Array.from({ length: 6 }, (_, i) => `rm-${tag}-${i}`);
const paidService = `rs-${tag}`;
const freeService = `rf-${tag}`;
const packageId = `rp-${tag}`;
const users: string[] = [];
const date = new Date(Date.now() + 6 * DAY).toISOString().slice(0, 10);
const at = (hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`).toISOString();

async function newUser() {
  const id = `ru-${tag}-${users.length}`;
  users.push(id);
  await db.insert(user).values({ id, name: "Race", email: `${id}@test.local`, createdAt: new Date(Date.now() - 90 * DAY) });

  return { id, name: "Race", email: `${id}@test.local` };
}

async function cardBooking(hour: number, master = 0) {
  const client = await newUser();
  const booked = await bookAppointment(client, { masterId: masterIds[master], serviceId: paidService, date, startsAt: at(hour), paymentMethod: "card" });
  assert.ok(booked.ok, booked.ok ? "" : booked.error);
  const paymentId = await createPayment({ userId: client.id, purpose: "appointment", amount: PRICE, refId: booked.appointmentId });
  const row = async () => (await db.select().from(appointments).where(eq(appointments.id, booked.appointmentId)))[0];

  return { client, paymentId, row };
}

before(async () => {
  await db.insert(services).values([
    { id: paidService, name: `Paid ${tag}`, durationMin: 60, price: PRICE },
    { id: freeService, name: `Free ${tag}`, durationMin: 60, price: PRICE, tags: [FREE_FIRST_TAG] },
  ]);
  await db.insert(masters).values(masterIds.map((id) => ({ id, name: id, specialty: "test" })));
  await db.insert(masterServices).values(masterIds.flatMap((masterId) => [paidService, freeService].map((serviceId) => ({ masterId, serviceId }))));
  await db.insert(masterSchedules).values(masterIds.flatMap((masterId) => Array.from({ length: 7 }, (_, weekday) => ({ masterId, weekday, startMin: 480, endMin: 1200 }))));
  await db.insert(packages).values({ id: packageId, name: `Pack ${tag}`, price: 3000, validDays: 60, supportDays: 30 });
  await db.insert(packageItems).values({ packageId, serviceId: paidService, quantity: 3 });
});

after(async () => {
  const owned = (await db.select({ id: clientPackages.id }).from(clientPackages).where(inArray(clientPackages.userId, users))).map((row) => row.id);
  if (owned.length) await db.delete(clientPackageCredits).where(inArray(clientPackageCredits.clientPackageId, owned));
  await db.delete(clientPackages).where(inArray(clientPackages.userId, users));
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, users));
  await db.delete(appointments).where(inArray(appointments.userId, users));
  for (const table of [payments, notifications, subscriptions]) await db.delete(table).where(inArray(table.userId, users));
  await db.delete(auditLog).where(inArray(auditLog.actorId, users));
  await db.delete(packageItems).where(eq(packageItems.packageId, packageId));
  await db.delete(packages).where(eq(packages.id, packageId));
  await db.delete(masterSchedules).where(inArray(masterSchedules.masterId, masterIds));
  await db.delete(masterServices).where(inArray(masterServices.masterId, masterIds));
  await db.delete(masters).where(inArray(masters.id, masterIds));
  await db.delete(services).where(inArray(services.id, [paidService, freeService]));
  await db.delete(user).where(inArray(user.id, users));
});

test("cancelling a booking that was paid a moment ago returns the money", async () => {
  const { client, paymentId, row } = await cardBooking(8);
  const stale = await row();
  await settlePayment(paymentId, "paid");
  assert.equal((await applyStatusChange(stale, "cancelled", { byOwner: true })).ok, true);
  assert.equal(await getBalance(client.id), PRICE);
  assert.equal((await row()).paymentStatus, "refunded");
});

test("a payment that arrives after the cancellation is returned and marked as refunded", async () => {
  const { client, paymentId, row } = await cardBooking(9);
  await applyStatusChange(await row(), "cancelled", { byOwner: true });
  await settlePayment(paymentId, "paid");
  assert.equal(await getBalance(client.id), PRICE);
  assert.equal((await row()).paymentStatus, "refunded");
});

test("payment and cancellation at the same moment never lose or double the money", async () => {
  const bookings = [];
  for (let i = 0; i < 6; i += 1) bookings.push(await cardBooking(10, i));

  for (const { client, paymentId, row } of bookings) {
    const snapshot = await row();
    await Promise.all([settlePayment(paymentId, "paid"), applyStatusChange(snapshot, "cancelled", { byOwner: false })]);
    assert.equal(await getBalance(client.id), PRICE);
  }
});

test("a no-show is not charged again when the card payment has just come in", async () => {
  const { client, paymentId, row } = await cardBooking(12);
  const stale = await row();
  await settlePayment(paymentId, "paid");
  await applyStatusChange(stale, "no_show", { byOwner: false, now: new Date(stale.startsAt.getTime() + 3_600_000) });
  assert.equal(await getBalance(client.id), 0);
});

test("a card payment after a charged no-show is returned to the wallet", async () => {
  const { client, paymentId, row } = await cardBooking(13);
  const visit = await row();
  await applyStatusChange(visit, "no_show", { byOwner: false, now: new Date(visit.startsAt.getTime() + 3_600_000) });
  assert.equal(await getBalance(client.id), -PRICE);
  await settlePayment(paymentId, "paid");
  assert.equal(await getBalance(client.id), 0);
});

test("two payments for one booking: the second one goes to the wallet", async () => {
  const { client, paymentId, row } = await cardBooking(14);
  const second = await createPayment({ userId: client.id, purpose: "appointment", amount: PRICE, refId: (await row()).id });
  await Promise.all([settlePayment(paymentId, "paid"), settlePayment(second, "paid")]);
  assert.equal(await getBalance(client.id), PRICE);
  assert.equal((await row()).paymentStatus, "paid");
});

test("the free first visit is given once even with parallel bookings", async () => {
  const client = await newUser();
  const results = await Promise.all(masterIds.slice(0, 3).map((masterId) => bookAppointment(client, { masterId, serviceId: freeService, date, startsAt: at(16) })));
  const free = results.filter((result) => result.ok && result.price === 0);
  assert.equal(free.length, 1);
});

test("parallel bookings do not exceed the limit of upcoming visits", async () => {
  const client = await newUser();
  const results = await Promise.all(masterIds.map((masterId) => bookAppointment(client, { masterId, serviceId: paidService, date, startsAt: at(18) })));
  assert.equal(results.filter((result) => result.ok).length, MAX_ACTIVE_BOOKINGS);
});

test("support paid twice lasts twice as long", async () => {
  const client = await newUser();

  for (let i = 0; i < 2; i += 1) {
    await settlePayment(await createPayment({ userId: client.id, purpose: "support", amount: SUPPORT_PRICE }), "paid");
  }

  const rows = await db.select().from(subscriptions).where(eq(subscriptions.userId, client.id));
  const until = Math.max(...rows.map((row) => row.validUntil.getTime()));
  assert.ok(Math.abs(until - Date.now() - 2 * SUPPORT_DAYS * DAY) < 60_000, new Date(until).toISOString());
});

test("a cancelled package does not leave free support behind", async () => {
  const client = await newUser();
  const owned = await db.transaction((tx) => grantPackage(tx, client.id, packageId));
  assert.equal((await getSupportAccess(client.id)).allowed, true);
  assert.equal((await cancelPackageWithRefund(client.id, owned))?.refund, 3000);
  assert.equal((await getSupportAccess(client.id)).allowed, false);
});
