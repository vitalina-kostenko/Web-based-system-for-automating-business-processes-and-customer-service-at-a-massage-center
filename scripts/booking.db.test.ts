import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { appointments, db, masters, masterSchedules, masterServices, promoCodes, services, user } from "../src/shared/models";
import { bookAppointment, type BookingRequest, type BookingUser } from "../src/features/book-appointment/api/booking.service";
import { rescheduleAppointment } from "../src/entities/appointment/api/reschedule.service";
import { promoUsageByCode } from "../src/entities/promo";

const tag = randomUUID().slice(0, 8);
const ids = { user: `u-${tag}`, service: `s-${tag}`, master: `m-${tag}`, promo: `p-${tag}` };
const client: BookingUser = { id: ids.user, name: "Test Client", email: `${tag}@test.local` };
const date = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
const at = (hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`).toISOString();
const request = (hour: number, extra: Partial<BookingRequest> = {}): BookingRequest => ({
  masterId: ids.master,
  serviceId: ids.service,
  date,
  startsAt: at(hour),
  ...extra,
});
const clientNo = (n: number): BookingUser => ({ ...client, id: `${ids.user}-${n}` });
const booked = () => db.select().from(appointments).where(eq(appointments.masterId, ids.master));

before(async () => {
  await db.insert(user).values({ id: ids.user, name: client.name, email: client.email });
  await db.insert(services).values({ id: ids.service, name: "Test", durationMin: 60, price: 1000 });
  await db.insert(masters).values({ id: ids.master, name: "Test Master", specialty: "test" });
  await db.insert(masterServices).values({ masterId: ids.master, serviceId: ids.service });
  await db.insert(masterSchedules).values(
    Array.from({ length: 7 }, (_, weekday) => ({ masterId: ids.master, weekday, startMin: 540, endMin: 1200 })),
  );
  await db.insert(promoCodes).values({ id: ids.promo, code: `T${tag}`.toUpperCase(), kind: "percent", value: 10, maxUses: 1 });
});

after(async () => {
  const rows = await booked();
  if (rows.length) await db.delete(appointments).where(inArray(appointments.id, rows.map((row) => row.id)));
  await db.delete(promoCodes).where(eq(promoCodes.id, ids.promo));
  await db.delete(masters).where(eq(masters.id, ids.master));
  await db.delete(services).where(eq(services.id, ids.service));
  await db.delete(user).where(eq(user.id, ids.user));
});

test("parallel bookings of one slot produce exactly one appointment", async () => {
  const results = await Promise.all(Array.from({ length: 30 }, () => bookAppointment(client, request(10))));
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal((await booked()).filter((row) => row.startsAt.getTime() === new Date(at(10)).getTime()).length, 1);
});

test("different slots of one master are all booked", async () => {
  const results = await Promise.all([12, 14, 16].map((hour) => bookAppointment(clientNo(2), request(hour))));
  assert.ok(results.every((result) => result.ok));
});

test("overlapping slot is rejected", async () => {
  const result = await bookAppointment(client, { ...request(10), startsAt: new Date(`${date}T10:30:00`).toISOString() });
  assert.equal(result.ok, false);
});

test("promo limit holds under parallel bookings", async () => {
  const code = `T${tag}`.toUpperCase();
  const results = await Promise.all([17, 18, 19].map((hour) => bookAppointment(clientNo(4), request(hour, { promoCode: code }))));
  assert.equal(results.filter((result) => result.ok).length, 1);
  const [promo] = await db.select().from(promoCodes).where(eq(promoCodes.id, ids.promo));
  assert.equal(promo.usedCount, 1);
});

test("promo use is recorded and counted in the analytics", async () => {
  const code = `T${tag}`.toUpperCase();
  const [used] = await db.select().from(appointments).where(eq(appointments.promoCode, code));
  assert.ok(used);
  assert.ok(used.promoDiscount > 0);
  const stats = (await promoUsageByCode()).find((row) => row.code === code);
  assert.equal(stats?.uses, 1);
  assert.equal(stats?.people, 1);
  assert.equal(stats?.saved, used.promoDiscount);
  assert.equal(stats?.revenue, used.price);
  await db.update(appointments).set({ status: "cancelled" }).where(eq(appointments.id, used.id));
  const afterCancel = (await promoUsageByCode()).find((row) => row.code === code);
  assert.equal(afterCancel?.uses, 1);
  assert.equal(afterCancel?.saved, 0);
  await db.update(appointments).set({ status: "pending" }).where(eq(appointments.id, used.id));
});

test("rejected booking does not consume a promo use", async () => {
  await db.update(promoCodes).set({ maxUses: 5, usedCount: 0 }).where(eq(promoCodes.id, ids.promo));
  const result = await bookAppointment(clientNo(5), request(10, { promoCode: `T${tag}`.toUpperCase() }));
  assert.equal(result.ok, false);
  const [promo] = await db.select().from(promoCodes).where(eq(promoCodes.id, ids.promo));
  assert.equal(promo.usedCount, 0);
});

test("reschedule cannot take an occupied slot", async () => {
  const rows = await booked();
  const target = rows.find((row) => row.startsAt.getTime() === new Date(at(12)).getTime());
  assert.ok(target);
  const result = await rescheduleAppointment(target, date, at(14));
  assert.equal(result.ok, false);
});
