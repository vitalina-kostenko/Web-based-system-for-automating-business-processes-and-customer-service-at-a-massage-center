import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray, like, or } from "drizzle-orm";
import {
  actionLimits, appointments, auditLog, db, giftCertificates, masterRates, masters, masterSchedules, masterServices, masterTimeOff, notifications,
  payments, referralCodes, referrals, services, user, visitNotes, waitlist, walletTransactions,
} from "@/shared/models";
import { findFreeSlots, rescheduleAppointment } from "@/entities/appointment";
import { notifyWaitlist } from "@/entities/waitlist";
import { getSyncVersion } from "@/features/live-sync";
import { getBoughtCertificate, listBoughtCertificates } from "@/entities/certificate";
import { getReferralCode, getReferralStats } from "@/entities/referral";
import { listAdvice, listMasterNotes } from "@/entities/visit-note";
import { getBalance } from "@/entities/wallet";
import { bookAppointment } from "@/features/book-appointment";
import { settleLatePayment, settlePayment } from "@/features/checkout/api/settle.service";
import { orderCertificate, redeemCertificate } from "@/features/gift-certificate";
import { buildPersonalExport } from "@/features/manage-account";
import { applyStatusChange } from "@/features/manage-appointment/api/status.service";
import { addTimeOff, removeTimeOff } from "@/features/manage-schedule";
import { listReplacements, replaceMaster } from "@/features/reschedule-appointment";
import { buildReport, readPeriod } from "@/features/export-report";
import { listCompletedVisits, saveRate } from "@/entities/payroll";
import { eraseAccountData } from "@/shared/services/auth/account-deletion.service";
import { rememberReferral } from "@/shared/services/auth/referral-link.service";
import { todayIso } from "@/shared/utils/calendar-grid.util";

const tag = randomUUID().slice(0, 8);
const HOUR = 3_600_000;
const ids = { service: `ct-s-${tag}`, a: `ct-a-${tag}`, b: `ct-b-${tag}`, c: `ct-c-${tag}`, staff: `ct-staff-${tag}`, other: `ct-other-${tag}` };
const owner = { id: `ct-owner-${tag}`, name: "Owner", role: "admin" };
const users: string[] = [];
let session = { id: "", role: "client" };
const current = () => ({ id: session.id, name: "Test", email: "t@test.local", role: session.role });

mock.module("next/cache", { namedExports: { revalidatePath: () => undefined } });

mock.module("@/shared/services/auth/session.service", {
  namedExports: {
    requireUser: async () => current(),
    getSessionUser: async () => current(),
    requireStaff: async () => { if (session.role !== "staff") throw new Error("not staff"); return current(); },
    requireAdmin: async () => { if (session.role !== "admin") throw new Error("not an admin"); return current(); },
  },
});

const day = (days: number) => { const date = new Date(); date.setDate(date.getDate() + days); return todayIso(date); };
const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`);
const row = async (id: string) => (await db.select().from(appointments).where(eq(appointments.id, id)))[0];

async function newUser() {
  const id = `ct-${tag}-${users.length}`;
  users.push(id);
  await db.insert(user).values({ id, name: "Client", email: `${id}@test.local` });

  return { id, name: "Client", email: `${id}@test.local` };
}

async function visit(userId: string, startsAt: Date, extra: Partial<typeof appointments.$inferInsert> = {}) {
  const id = randomUUID();
  await db.insert(appointments).values({
    id, userId, clientName: "Client", clientEmail: "x@test.local", serviceId: ids.service, masterId: ids.a, startsAt,
    endsAt: new Date(startsAt.getTime() + HOUR), price: 1000, status: "confirmed", paymentStatus: "paid", paymentMethod: "wallet", ...extra,
  });

  return id;
}

before(async () => {
  await db.insert(user).values([ids.staff, ids.other].map((id) => ({ id, name: id, email: `${id}@test.local`, role: "staff" as const })));
  await db.insert(services).values({ id: ids.service, name: `S ${tag}`, durationMin: 60, price: 1000 });
  await db.insert(masters).values([
    { id: ids.a, name: `A ${tag}`, specialty: "t", userId: ids.staff },
    { id: ids.b, name: `B ${tag}`, specialty: "t", userId: ids.other },
    { id: ids.c, name: `C ${tag}`, specialty: "t" },
  ]);
  await db.insert(masterServices).values([ids.a, ids.b].map((masterId) => ({ masterId, serviceId: ids.service })));
  await db.insert(masterSchedules).values([ids.a, ids.b, ids.c].flatMap((masterId) => Array.from({ length: 7 }, (_, weekday) => ({ masterId, weekday, startMin: 540, endMin: 1080 }))));
});

after(async () => {
  const people = [...users, ids.staff, ids.other];
  const gifts = (await db.select({ id: giftCertificates.id }).from(giftCertificates).where(inArray(giftCertificates.buyerId, people))).map((gift) => gift.id);
  await db.delete(auditLog).where(or(inArray(auditLog.actorId, [...people, owner.id]), inArray(auditLog.targetId, [...people, ...gifts])));
  for (const table of [walletTransactions, notifications, payments, appointments, referralCodes]) await db.delete(table).where(inArray(table.userId, people));
  await db.delete(giftCertificates).where(inArray(giftCertificates.buyerId, people));
  await db.delete(referrals).where(inArray(referrals.invitedId, people));
  await db.delete(waitlist).where(inArray(waitlist.userId, people));
  await db.delete(actionLimits).where(like(actionLimits.key, `%${tag}%`));
  await db.delete(masters).where(inArray(masters.id, [ids.a, ids.b, ids.c]));
  await db.delete(services).where(eq(services.id, ids.service));
  await db.delete(user).where(inArray(user.id, people));
});

const awayFrom = { masterId: ids.a, from: day(5), to: day(7), reason: "vacation" as const };

test("time off closes exactly these days and opens them again after removal", async () => {
  const slots = async (days: number) => (await findFreeSlots({ masterId: ids.a, date: day(days), durationMin: 60 })).length;
  assert.ok((await slots(5)) > 0);
  const added = await addTimeOff(owner, awayFrom);
  assert.ok(added.ok);
  assert.deepEqual([await slots(5), await slots(6), await slots(7)], [0, 0, 0]);
  assert.ok((await slots(4)) > 0 && (await slots(8)) > 0);
  assert.equal((await addTimeOff(owner, { ...awayFrom, from: day(7), to: day(9) })).ok, false, "overlap");
  assert.equal((await addTimeOff(owner, { ...awayFrom, from: day(12), to: day(11) })).ok, false, "wrong order");
  assert.equal((await addTimeOff(owner, { ...awayFrom, from: "2026-02-31", to: "2027-02-31" })).ok, false, "not a real date");
  assert.equal((await addTimeOff(owner, { ...awayFrom, from: day(-9), to: day(-8) })).ok, false, "in the past");
  const client = await newUser();
  const blocked = await bookAppointment(client, { masterId: ids.a, serviceId: ids.service, date: day(6), startsAt: at(day(6), 10).toISOString() });
  assert.equal(blocked.ok, false);
  const [saved] = await db.select().from(masterTimeOff).where(eq(masterTimeOff.masterId, ids.a));
  assert.equal((await removeTimeOff(owner, saved.id)).ok, true);
  assert.equal((await removeTimeOff(owner, saved.id)).ok, false);
  assert.ok((await slots(6)) > 0);
});

test("a booking and a day off at the same moment never leave an unnoticed booking", async () => {
  const client = await newUser();
  const date = day(10);

  const [booked, added] = await Promise.all([
    bookAppointment(client, { masterId: ids.a, serviceId: ids.service, date, startsAt: at(date, 10).toISOString() }),
    addTimeOff(owner, { ...awayFrom, from: date, to: date }),
  ]);

  assert.ok(added.ok);
  assert.equal(added.affected.length, booked.ok ? 1 : 0);
  await db.delete(masterTimeOff).where(eq(masterTimeOff.masterId, ids.a));
});

test("a booked client moves to another free master or cancels without a penalty", async () => {
  const client = await newUser();
  const today = new Date(Date.now() + 3 * HOUR);
  const date = day(5);
  const first = await visit(client.id, at(date, 10));
  const second = await visit(client.id, at(date, 12));
  assert.deepEqual(await listReplacements(await row(first)), [], "the master is not away yet");
  assert.equal((await replaceMaster(await row(first), ids.b)).ok, false);
  const added = await addTimeOff(owner, { ...awayFrom, from: day(0), to: date });
  assert.ok(added.ok);
  assert.deepEqual(added.affected.map((item) => item.id).filter((id) => id === first || id === second), [first, second]);
  assert.deepEqual((await listReplacements(await row(first))).map((master) => master.id), [ids.b], "only a master with this service");
  assert.equal((await replaceMaster(await row(first), ids.c)).ok, false);

  const rival = await visit((await newUser()).id, at(date, 12), { masterId: ids.b });
  assert.equal((await replaceMaster(await row(second), ids.b)).ok, false, "the time is taken");
  await db.delete(appointments).where(eq(appointments.id, rival));

  const known = await row(first);
  const results = await Promise.all([replaceMaster(known, ids.b), replaceMaster(known, ids.b)]);
  assert.equal(results.filter((result) => result.ok).length, 1);
  const moved = await row(first);
  assert.deepEqual([moved.masterId, moved.status, moved.price, moved.startsAt.getTime()], [ids.b, "pending", 1000, at(date, 10).getTime()]);

  const soon: string = await visit(client.id, today);

  if (todayIso(today) === day(0)) {
    assert.equal((await applyStatusChange(await row(soon), "cancelled", { byOwner: true })).ok, true);
    assert.equal((await row(soon)).lateCancel, false, "not the client's fault");
    assert.equal(await getBalance(client.id), 1000);
  }

  await db.delete(masterTimeOff).where(eq(masterTimeOff.masterId, ids.a));
});

test("a certificate works only after payment, once, and the code is not stored openly", async () => {
  const buyer = await newUser();
  const friend = await newUser();
  const { id, paymentId } = await orderCertificate({ buyerId: buyer.id, amount: 700, recipient: "Olena", message: "Rest", design: "waves" });
  assert.equal((await listBoughtCertificates(buyer.id)).length, 0, "not paid yet");
  assert.ok(await settlePayment(paymentId, "paid", { silent: true }));
  const card = (await getBoughtCertificate(id, buyer.id))!;
  assert.match(card.code, /^CALMA(-[2-9A-HJ-NP-Z]{4}){3}$/);
  assert.equal(await getBoughtCertificate(id, friend.id), null, "another person cannot open the card");
  const [stored] = await db.select().from(giftCertificates).where(eq(giftCertificates.id, id));
  assert.ok(![stored.code, stored.codeHash, stored.recipient, stored.message].some((value) => value!.includes(card.code) || value === "Olena" || value === "Rest"));

  const results = await Promise.all([redeemCertificate(friend, card.code.toLowerCase()), redeemCertificate(friend, card.code), redeemCertificate(buyer, card.code)]);
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal((await getBalance(friend.id)) + (await getBalance(buyer.id)), 700);
  assert.equal(await redeemCertificate(friend, "CALMA-AAAA-BBBB-CCCC"), null);
});

test("an unpaid certificate is cancelled and late money goes to the wallet", async () => {
  const buyer = await newUser();
  const { id, paymentId } = await orderCertificate({ buyerId: buyer.id, amount: 500, design: "stones" });
  await settlePayment(paymentId, "failed", { silent: true });
  assert.equal((await db.select().from(giftCertificates).where(eq(giftCertificates.id, id)))[0].status, "cancelled");
  assert.ok(await settleLatePayment(paymentId));
  assert.equal(await getBalance(buyer.id), 500);
  assert.equal((await listBoughtCertificates(buyer.id)).length, 0);
});

test("only the visit's master writes a note, it is encrypted, and the client sees only the advice", async () => {
  const { saveVisitNoteAction } = await import("@/features/visit-notes/api/visit-notes.actions");
  const client = await newUser();
  const done = await visit(client.id, new Date(Date.now() - 30 * HOUR), { status: "completed" });
  const open = await visit(client.id, at(day(9), 15));
  const note = { appointmentId: done, work: "neck", attention: "left shoulder", advice: "warm shower" };
  session = { id: ids.other, role: "staff" };
  assert.equal((await saveVisitNoteAction(note)).ok, false, "another master");
  session = { id: client.id, role: "client" };
  await assert.rejects(saveVisitNoteAction(note), /not staff/);
  session = { id: ids.staff, role: "staff" };
  assert.equal((await saveVisitNoteAction({ ...note, appointmentId: open })).ok, false, "not completed");
  assert.equal((await saveVisitNoteAction({ ...note, work: "x".repeat(1001) })).ok, false);
  assert.equal((await saveVisitNoteAction(note)).ok, true);
  const [stored] = await db.select().from(visitNotes).where(eq(visitNotes.appointmentId, done));
  for (const value of [stored.work, stored.attention, stored.advice]) assert.match(value!, /^enc:v2:/);
  assert.deepEqual([...(await listAdvice(client.id)).values()], ["warm shower"]);
  assert.equal((await listMasterNotes(ids.b)).length, 0);
  assert.equal((await buildPersonalExport(client.id)).notesFromMasters[0].attention, "left shoulder");
  const messages = await db.select().from(notifications).where(eq(notifications.userId, client.id));
  assert.equal(messages.length, 1);
  assert.ok(!messages[0].body.includes("shower"), "the message does not reveal the advice");
  await saveVisitNoteAction({ ...note, advice: "sleep more" });
  assert.equal((await db.select().from(notifications).where(eq(notifications.userId, client.id))).length, 1, "an edit is not announced again");
  await db.delete(appointments).where(eq(appointments.id, open));
  await eraseAccountData(client.id);
  assert.equal((await db.select().from(visitNotes).where(eq(visitNotes.clientId, client.id))).length, 0);
});

test("both friends get the bonus once, only after a real visit", async () => {
  const inviter = await newUser();
  const friend = await newUser();
  const code = (await getReferralCode(inviter.id))!;
  assert.equal(await getReferralCode(inviter.id), code);
  await rememberReferral(inviter.id, code);
  assert.equal((await getReferralStats(inviter.id)).invited, 0, "nobody invites themselves");
  await rememberReferral(friend.id, "WRONGCOD");
  await rememberReferral(friend.id, code);
  await rememberReferral(friend.id, code);
  assert.deepEqual(await getReferralStats(inviter.id), { invited: 1, rewarded: 0 });

  const complete = async (price: number) => {
    const id = await visit(friend.id, new Date(Date.now() - 5 * HOUR), { price });

    return applyStatusChange(await row(id), "completed", { byOwner: false });
  };

  await complete(100);
  assert.equal(await getBalance(friend.id), 0, "a cheap visit does not count");
  await Promise.all([complete(1000), complete(1000)]);
  assert.deepEqual([await getBalance(friend.id), await getBalance(inviter.id)], [100, 100]);
  assert.deepEqual(await getReferralStats(inviter.id), { invited: 1, rewarded: 1 });
});

test("the report covers whole days of the period and only an administrator changes the percentage", async () => {
  assert.equal(readPeriod("2026-01-01", "2027-01-02"), null);
  assert.equal(readPeriod("2026-02-02", "2026-02-01"), null);
  assert.equal(readPeriod("2026-02-31", "2026-03-01"), null);
  const period = readPeriod("2026-12-31", "2026-12-31")!;
  assert.deepEqual([period.start, period.end], [new Date(2026, 11, 31), new Date(2027, 0, 1)]);
  await saveRate({ masterId: ids.a, fromMonth: "2026-01", percent: 30 });
  await saveRate({ masterId: ids.a, fromMonth: "2026-01", percent: 45 });
  assert.deepEqual((await db.select().from(masterRates).where(eq(masterRates.masterId, ids.a))).map((rate) => rate.percent), [45]);
  const client = await newUser();
  const moment = at("2020-03-31", 23);
  await visit(client.id, moment, { status: "completed", price: 0 });
  await visit(client.id, moment, { status: "completed", price: 810, discountPercent: 10, promoDiscount: 90 });
  await visit(client.id, moment, { status: "no_show" });
  await visit(client.id, at("2020-04-01", 0), { status: "completed" });
  const march = await listCompletedVisits(new Date(2020, 2, 1), new Date(2020, 3, 1));
  assert.deepEqual(march.filter((item) => item.masterId === ids.a).map((item) => [item.price, item.fullPrice]).sort(), [[0, 1000], [810, 1000]]);
  const file = await buildReport(readPeriod(day(-3), day(0))!, (key) => String(key));
  assert.equal(file.subarray(0, 2).toString(), "PK");
  const { saveRateAction } = await import("@/features/manage-payroll/api/payroll.actions");
  session = { id: ids.staff, role: "staff" };
  await assert.rejects(saveRateAction({ masterId: ids.a, month: "2026-01", percent: 99 }), /not an admin/);
  session = { id: owner.id, role: "admin" };
  assert.equal((await saveRateAction({ masterId: ids.a, month: "2026-01", percent: 101 })).ok, false);
  assert.equal((await saveRateAction({ masterId: ids.a, month: "2026-13", percent: 10 })).ok, false);
});

test("a booking that went to another master is not moved by the old master's free hours", async () => {
  const client = await newUser();
  const date = day(14);
  const id = await visit(client.id, at(date, 10));
  const stale = await row(id);
  assert.ok((await addTimeOff(owner, { ...awayFrom, from: date, to: date })).ok);
  assert.equal((await replaceMaster(stale, ids.b)).ok, true);
  const other = await visit((await newUser()).id, at(day(15), 11), { masterId: ids.b });
  assert.equal((await rescheduleAppointment(stale, day(15), at(day(15), 11).toISOString())).ok, false);
  assert.equal((await row(id)).startsAt.getTime(), at(date, 10).getTime());
  await db.delete(appointments).where(inArray(appointments.id, [id, other]));
  await db.delete(masterTimeOff).where(eq(masterTimeOff.masterId, ids.a));
});

test("the waitlist is not invited to a closed day, and everybody hears when the master is back", async () => {
  const booked = await newUser();
  const waiting = await newUser();
  const date = day(16);
  const id = await visit(booked.id, at(date, 10));
  await db.insert(waitlist).values({ id: randomUUID(), userId: waiting.id, serviceId: ids.service, masterId: ids.a, date });
  const added = await addTimeOff(owner, { ...awayFrom, from: date, to: date });
  assert.ok(added.ok);
  const titles = async (userId: string) => (await db.select().from(notifications).where(eq(notifications.userId, userId))).map((item) => item.title);
  await notifyWaitlist(ids.a, at(date, 10));
  assert.deepEqual(await titles(waiting.id), [], "the day is closed");

  const { updateStatusAction } = await import("@/features/manage-appointment/api/manage-appointment.actions");
  await db.update(appointments).set({ status: "pending" }).where(eq(appointments.id, id));
  session = { id: owner.id, role: "admin" };
  assert.equal((await updateStatusAction({ id, status: "confirmed" })).ok, false, "nobody can receive the client");

  const { removeTimeOffAction } = await import("@/features/manage-schedule/api/time-off.actions");
  const [period] = await db.select().from(masterTimeOff).where(eq(masterTimeOff.masterId, ids.a));
  assert.equal((await removeTimeOffAction({ id: period.id })).ok, true);
  assert.deepEqual(await titles(booked.id), ["Your master is available again"]);
  assert.deepEqual(await titles(waiting.id), ["A slot opened up"]);
  assert.equal((await updateStatusAction({ id, status: "confirmed" })).ok, true);
});

test("open pages notice a changed master and new days off", async () => {
  const client = await newUser();
  const me = { ...client, role: "client" as const };
  const id = await visit(client.id, at(day(18), 10), { status: "pending" });
  const first = await getSyncVersion(me);
  await db.update(appointments).set({ masterId: ids.b }).where(eq(appointments.id, id));
  const second = await getSyncVersion(me);
  assert.notEqual(first, second);
  assert.ok((await addTimeOff(owner, { ...awayFrom, masterId: ids.b, from: day(18), to: day(18) })).ok);
  assert.notEqual(second, await getSyncVersion(me));
  await db.delete(masterTimeOff).where(eq(masterTimeOff.masterId, ids.b));
});

test("a note is not kept about a client who has deleted the account", async () => {
  const { saveVisitNoteAction } = await import("@/features/visit-notes/api/visit-notes.actions");
  const client = await newUser();
  const id = await visit(client.id, new Date(Date.now() - 30 * HOUR), { status: "completed" });
  await db.delete(user).where(eq(user.id, client.id));
  session = { id: ids.staff, role: "staff" };
  assert.equal((await saveVisitNoteAction({ appointmentId: id, work: "neck", attention: "", advice: "rest" })).ok, false);
  assert.equal((await db.select().from(visitNotes).where(eq(visitNotes.appointmentId, id))).length, 0);
});
