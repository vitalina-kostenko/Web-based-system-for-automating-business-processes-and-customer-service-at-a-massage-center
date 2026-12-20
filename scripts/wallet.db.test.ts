import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { eq, inArray, like } from "drizzle-orm";
import {
  appointments,
  clientPackageCredits,
  clientPackages,
  db,
  masters,
  masterSchedules,
  masterServices,
  packageItems,
  packages,
  notifications,
  payments,
  services,
  subscriptions,
  walletTransactions,
} from "../src/shared/models";
import { bookAppointment, type BookingRequest, type BookingUser } from "../src/features/book-appointment/api/booking.service";
import { applyStatusChange } from "../src/features/manage-appointment/api/status.service";
import { settlePayment } from "../src/features/checkout/api/settle.service";
import { addEntry, chargeWallet, getBalance } from "../src/entities/wallet";
import { createPayment } from "../src/entities/payment";
import { grantPackage, listClientPackages } from "../src/entities/package";

const tag = randomUUID().slice(0, 8);
const ids = { service: `s-${tag}`, doctor: `d-${tag}`, master: `m-${tag}`, pkg: `p-${tag}` };
const userIds: string[] = [];
const newUser = (): BookingUser => {
  const id = `w-${tag}-${userIds.length}`;
  userIds.push(id);
  return { id, name: "Wallet Test", email: `${id}@test.local` };
};
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`).toISOString();
let slotDay = 3;
const nextRequest = (extra: Partial<BookingRequest> = {}): BookingRequest => {
  const date = day(slotDay++);
  return { masterId: ids.master, serviceId: ids.service, date, startsAt: at(date, 11), ...extra };
};
const fund = (userId: string, amount: number) => db.transaction((tx) => addEntry(tx, { userId, amount, kind: "topup", description: "test" }));
const row = async (id: string) => (await db.select().from(appointments).where(eq(appointments.id, id)))[0];

before(async () => {
  await db.insert(services).values([
    { id: ids.service, name: `Масаж ${tag}`, durationMin: 60, price: 1000 },
    { id: ids.doctor, name: `Лікар ${tag}`, durationMin: 30, price: 600, tags: ["consultation", "free_first"] },
  ]);
  await db.insert(masters).values({ id: ids.master, name: "Test Master", specialty: "test" });
  await db.insert(masterServices).values([
    { masterId: ids.master, serviceId: ids.service },
    { masterId: ids.master, serviceId: ids.doctor },
  ]);
  await db.insert(masterSchedules).values(Array.from({ length: 7 }, (_, weekday) => ({ masterId: ids.master, weekday, startMin: 540, endMin: 1200 })));
  await db.insert(packages).values({ id: ids.pkg, name: `Пакет ${tag}`, price: 1500, validDays: 30, supportDays: 30 });
  await db.insert(packageItems).values({ packageId: ids.pkg, serviceId: ids.service, quantity: 2 });
});

after(async () => {
  await db.delete(appointments).where(eq(appointments.masterId, ids.master));
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, userIds));
  await db.delete(payments).where(inArray(payments.userId, userIds));
  await db.delete(notifications).where(inArray(notifications.userId, userIds));
  await db.delete(subscriptions).where(inArray(subscriptions.userId, userIds));
  const owned = await db.select({ id: clientPackages.id }).from(clientPackages).where(inArray(clientPackages.userId, userIds));
  if (owned.length) {
    await db.delete(clientPackageCredits).where(inArray(clientPackageCredits.clientPackageId, owned.map((o) => o.id)));
    await db.delete(clientPackages).where(inArray(clientPackages.id, owned.map((o) => o.id)));
  }
  await db.delete(packages).where(eq(packages.id, ids.pkg));
  await db.delete(masters).where(eq(masters.id, ids.master));
  await db.delete(services).where(like(services.id, `%-${tag}`));
});

test("гаманець: 10 паралельних списань по 300 з 1000 - проходять рівно 3", async () => {
  const user = newUser();
  await fund(user.id, 1000);
  const results = await Promise.all(
    Array.from({ length: 10 }, () => db.transaction((tx) => chargeWallet(tx, { userId: user.id, amount: 300, kind: "payment", description: "t" }))),
  );
  assert.equal(results.filter((r) => r.ok).length, 3);
  assert.equal(await getBalance(user.id), 100);
});

test("гаманець: штраф може зробити баланс від'ємним, звичайне списання - ні", async () => {
  const user = newUser();
  const plain = await db.transaction((tx) => chargeWallet(tx, { userId: user.id, amount: 500, kind: "payment", description: "t" }));
  assert.equal(plain.ok, false);
  await db.transaction((tx) => chargeWallet(tx, { userId: user.id, amount: 500, kind: "penalty", description: "t", allowNegative: true }));
  assert.equal(await getBalance(user.id), -500);
});

test("платіж: поповнення зараховується один раз навіть при повторних викликах + бонус", async () => {
  const user = newUser();
  const id = await createPayment({ userId: user.id, purpose: "topup", amount: 3000 });
  await Promise.all([settlePayment(id, "paid"), settlePayment(id, "paid"), settlePayment(id, "paid")]);
  assert.equal(await getBalance(user.id), 3150);
});

test("платіж: відхилений або скасований нічого не зараховує і не може стати оплаченим", async () => {
  const user = newUser();
  const failed = await createPayment({ userId: user.id, purpose: "topup", amount: 500 });
  await settlePayment(failed, "failed");
  await settlePayment(failed, "paid");
  const cancelled = await createPayment({ userId: user.id, purpose: "topup", amount: 500 });
  await settlePayment(cancelled, "cancelled");
  assert.equal(await getBalance(user.id), 0);
});

test("запис з гаманця: недостатньо коштів - запису немає; достатньо - оплачено і списано", async () => {
  const user = newUser();
  const fail = await bookAppointment(user, nextRequest({ paymentMethod: "wallet" }));
  assert.equal(fail.ok, false);
  await fund(user.id, 1200);
  const ok = await bookAppointment(user, nextRequest({ paymentMethod: "wallet" }));
  assert.ok(ok.ok);
  assert.equal((await row(ok.appointmentId)).paymentStatus, "paid");
  assert.equal(await getBalance(user.id), 200);
});

test("скасування оплаченого з гаманця повертає гроші один раз", async () => {
  const user = newUser();
  await fund(user.id, 1000);
  const booked = await bookAppointment(user, nextRequest({ paymentMethod: "wallet" }));
  assert.ok(booked.ok);
  const appointment = await row(booked.appointmentId);
  const [a, b] = await Promise.all([
    applyStatusChange(appointment, "cancelled", { byOwner: true }),
    applyStatusChange(appointment, "cancelled", { byOwner: true }),
  ]);
  assert.equal([a, b].filter((r) => r.ok).length, 1);
  assert.equal(await getBalance(user.id), 1000);
  const after = await row(booked.appointmentId);
  assert.equal(after.paymentStatus, "refunded");
  assert.equal(after.lateCancel, false);
});

test("пакет: сеанси списуються, скасування повертає сеанс, без сеансів запис відхиляється", async () => {
  const user = newUser();
  await db.transaction((tx) => grantPackage(tx, user.id, ids.pkg));
  const first = await bookAppointment(user, nextRequest({ paymentMethod: "package" }));
  const second = await bookAppointment(user, nextRequest({ paymentMethod: "package" }));
  assert.ok(first.ok && second.ok);
  assert.equal((await bookAppointment(user, nextRequest({ paymentMethod: "package" }))).ok, false);
  await applyStatusChange(await row(first.appointmentId), "cancelled", { byOwner: true });
  const [pack] = await listClientPackages(user.id);
  assert.equal(pack.credits[0].used, 1);
  assert.ok((await bookAppointment(user, nextRequest({ paymentMethod: "package" }))).ok);
});

test("пакет: дві паралельні оплати останнім сеансом - проходить одна", async () => {
  const user = newUser();
  await db.transaction((tx) => grantPackage(tx, user.id, ids.pkg));
  await bookAppointment(user, nextRequest({ paymentMethod: "package" }));
  const results = await Promise.all([
    bookAppointment(user, nextRequest({ paymentMethod: "package" })),
    bookAppointment(user, nextRequest({ paymentMethod: "package" })),
  ]);
  assert.equal(results.filter((r) => r.ok).length, 1);
});

test("лікар: перша консультація безкоштовна, друга - за повною ціною", async () => {
  const user = newUser();
  const first = await bookAppointment(user, nextRequest({ serviceId: ids.doctor }));
  assert.ok(first.ok);
  assert.equal(first.price, 0);
  assert.equal((await row(first.appointmentId)).paymentStatus, "paid");
  const second = await bookAppointment(user, nextRequest({ serviceId: ids.doctor }));
  assert.ok(second.ok);
  assert.equal(second.price, 600);
});

test("неявка: неоплачений візит списується повністю, навіть у мінус", async () => {
  const user = newUser();
  const booked = await bookAppointment(user, nextRequest());
  assert.ok(booked.ok);
  const appointment = { ...(await row(booked.appointmentId)), status: "confirmed" as const };
  await db.update(appointments).set({ status: "confirmed" }).where(eq(appointments.id, booked.appointmentId));
  const early = await applyStatusChange(appointment, "no_show", { byOwner: false });
  assert.equal(early.ok, false);
  const later = new Date(appointment.startsAt.getTime() + 3_600_000);
  const result = await applyStatusChange(appointment, "no_show", { byOwner: false, now: later });
  assert.ok(result.ok);
  assert.equal(await getBalance(user.id), -1000);
  assert.equal((await row(booked.appointmentId)).status, "no_show");
});

test("клієнт із неявками не може записатись з оплатою на місці", async () => {
  const user = newUser();
  for (let i = 0; i < 3; i++) {
    await db.insert(appointments).values({
      id: randomUUID(), userId: user.id, clientName: "x", clientEmail: user.email, serviceId: ids.service, masterId: ids.master,
      startsAt: new Date(Date.now() - (i + 2) * 86_400_000), endsAt: new Date(Date.now() - (i + 2) * 86_400_000 + 3_600_000),
      status: "no_show", price: 1000,
    });
  }
  const onsite = await bookAppointment(user, nextRequest({ paymentMethod: "onsite" }));
  assert.equal(onsite.ok, false);
  const card = await bookAppointment(user, nextRequest({ paymentMethod: "card" }));
  assert.ok(card.ok);
});

test("картка: оплата запису позначає його оплаченим; якщо запис скасовано - гроші на гаманець", async () => {
  const user = newUser();
  const booked = await bookAppointment(user, nextRequest({ paymentMethod: "card" }));
  assert.ok(booked.ok);
  assert.equal((await row(booked.appointmentId)).paymentStatus, "unpaid");
  const pay = await createPayment({ userId: user.id, purpose: "appointment", amount: booked.price, refId: booked.appointmentId });
  await settlePayment(pay, "paid");
  assert.equal((await row(booked.appointmentId)).paymentStatus, "paid");

  const other = await bookAppointment(user, nextRequest({ paymentMethod: "card" }));
  assert.ok(other.ok);
  const pay2 = await createPayment({ userId: user.id, purpose: "appointment", amount: other.price, refId: other.appointmentId });
  await applyStatusChange(await row(other.appointmentId), "cancelled", { byOwner: true });
  await settlePayment(pay2, "paid");
  assert.equal(await getBalance(user.id), 1000);
});

test("ліміт: четвертий активний запис відхиляється", async () => {
  const user = newUser();
  for (let i = 0; i < 3; i++) assert.ok((await bookAppointment(user, nextRequest())).ok);
  const fourth = await bookAppointment(user, nextRequest());
  assert.equal(fourth.ok, false);
});

test("підтримка й пакет через оплату карткою", async () => {
  const user = newUser();
  const support = await createPayment({ userId: user.id, purpose: "support", amount: 150 });
  await settlePayment(support, "paid");
  assert.equal((await db.select().from(subscriptions).where(eq(subscriptions.userId, user.id))).length, 1);
  const pkg = await createPayment({ userId: user.id, purpose: "package", amount: 1500, refId: ids.pkg });
  await settlePayment(pkg, "paid");
  assert.equal((await listClientPackages(user.id)).length, 1);
});
