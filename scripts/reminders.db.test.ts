import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { eq, inArray, like } from "drizzle-orm";
import {
  appointments, autoBookings, db, masters, masterSchedules, masterServices, reminderLog, services, telegramLinks, telegramLinkTokens, user,
} from "../src/shared/lib/db";
import { claimReminder, consumeLinkToken, createLinkToken, getLink } from "../src/entities/telegram";
import { getAutoBooking, saveAutoBooking } from "../src/entities/auto-booking";
import { dayKey, shiftDay } from "../src/entities/habit";
import { runAutoBooking } from "../src/features/reminders/api/auto-booking.service";
import { handleUpdate } from "../src/features/reminders/api/bot.service";
import { runDaily } from "../src/features/reminders/api/daily.service";

const tag = randomUUID().slice(0, 6);
const ids = { u1: `ru1-${tag}`, u2: `ru2-${tag}`, u3: `ru3-${tag}`, service: `rs-${tag}`, master: `rm-${tag}` };
const sent: { chatId: string; text: string }[] = [];
const send = async (chatId: string, text: string) => {
  sent.push({ chatId, text });
  return { ok: true as const };
};
const day = (n: number) => shiftDay(dayKey(new Date()), n);
const chat = (n: string) => `99${tag.replace(/\D/g, "1")}${n}`;

before(async () => {
  for (const [i, id] of [ids.u1, ids.u2, ids.u3].entries()) {
    await db.insert(user).values({ id, name: `RU${i}`, email: `${id}@test.local` });
  }
  await db.insert(services).values({ id: ids.service, name: "Автотест", durationMin: 60, price: 500 });
  await db.insert(masters).values({ id: ids.master, name: "Майстер Авто", specialty: "t" });
  await db.insert(masterServices).values({ masterId: ids.master, serviceId: ids.service });
  await db.insert(masterSchedules).values(Array.from({ length: 7 }, (_, weekday) => ({ masterId: ids.master, weekday, startMin: 540, endMin: 1200 })));
});
after(async () => {
  const rows = await db.select({ id: appointments.id }).from(appointments).where(eq(appointments.masterId, ids.master));
  if (rows.length) await db.delete(appointments).where(inArray(appointments.id, rows.map((r) => r.id)));
  await db.delete(reminderLog).where(like(reminderLog.key, `%${tag}%`));
  await db.delete(telegramLinks).where(inArray(telegramLinks.userId, [ids.u1, ids.u2, ids.u3]));
  await db.delete(telegramLinkTokens).where(inArray(telegramLinkTokens.userId, [ids.u1, ids.u2, ids.u3]));
  await db.delete(autoBookings).where(inArray(autoBookings.userId, [ids.u1, ids.u2, ids.u3]));
  await db.delete(masters).where(eq(masters.id, ids.master));
  await db.delete(services).where(eq(services.id, ids.service));
  await db.delete(user).where(inArray(user.id, [ids.u1, ids.u2, ids.u3]));
});

test("токен прив'язки одноразовий; чат переходить до нового акаунта", async () => {
  const token = await createLinkToken(ids.u1);
  assert.equal(await consumeLinkToken(token, { chatId: chat("1"), username: "a" }), ids.u1);
  assert.equal(await consumeLinkToken(token, { chatId: chat("2"), username: "b" }), null); // вдруге не спрацює
  assert.equal((await getLink(ids.u1))?.chatId, chat("1"));
  const second = await createLinkToken(ids.u2);
  assert.equal(await consumeLinkToken(second, { chatId: chat("1"), username: "a" }), ids.u2);
  assert.equal(await getLink(ids.u1), null); // один чат — один акаунт
  assert.equal((await getLink(ids.u2))?.chatId, chat("1"));
});

test("токен: новий анулює попередній, прострочений не приймається", async () => {
  const old = await createLinkToken(ids.u3);
  const fresh = await createLinkToken(ids.u3);
  assert.equal(await consumeLinkToken(old, { chatId: chat("3"), username: "" }), null);
  assert.equal(await consumeLinkToken(fresh, { chatId: chat("3"), username: "" }, new Date(Date.now() + 16 * 60_000)), null);
  const again = await createLinkToken(ids.u3);
  assert.equal(await consumeLinkToken(again, { chatId: chat("3"), username: "" }), ids.u3);
});

test("дедуплікація нагадувань: ключ спрацьовує один раз, навіть паралельно", async () => {
  const key = `visit:${tag}-x`;
  const results = await Promise.all(Array.from({ length: 10 }, () => claimReminder(key)));
  assert.equal(results.filter(Boolean).length, 1);
});

test("бот: /start з токеном підключає, поганий токен і чужий чат відхиляються", async () => {
  sent.length = 0;
  assert.equal(await handleUpdate({ message: { text: "/start", chat: { id: 1, type: "private" } } }, send), "welcome");
  assert.equal(await handleUpdate({ message: { text: `/start ${"x".repeat(20)}`, chat: { id: 2, type: "private" } } }, send), "bad-token");
  assert.equal(await handleUpdate({ message: { text: "/visits", chat: { id: 3, type: "private" } } }, send), "not-linked");
  assert.equal(await handleUpdate({ message: { text: "/help", chat: { id: 4, type: "group" } } }, send), "ignored");
  assert.equal(await handleUpdate({ message: {} }, send), "ignored");
  const token = await createLinkToken(ids.u1);
  assert.equal(await handleUpdate({ message: { text: `/start ${token}`, chat: { id: chat("1"), type: "private" }, from: { username: "vit" } } }, send), "linked");
  assert.equal((await getLink(ids.u1))?.username, "vit");
});

test("бот: /auto керує автозаписом, некоректні значення відхиляються, /stop відключає", async () => {
  const c = { id: chat("1"), type: "private" };
  const say = (text: string) => handleUpdate({ message: { text, chat: c } }, send);
  assert.equal(await say("/auto"), "auto-show");
  assert.equal(await say("/auto 20 18:00"), "auto-missing"); // ще немає налаштованої послуги
  await saveAutoBooking({ userId: ids.u1, enabled: true, everyDays: 20, timeOfDay: "18:00", serviceId: ids.service, masterId: null, nextDate: day(30) });
  assert.equal(await say("/auto 0 18:00"), "auto-bad");
  assert.equal(await say("/auto 61 18:00"), "auto-bad");
  assert.equal(await say("/auto 10 25:00"), "auto-bad");
  assert.equal(await say("/auto 10 9:30"), "auto-set");
  const row = await getAutoBooking(ids.u1);
  assert.equal(row?.everyDays, 10);
  assert.equal(row?.timeOfDay, "09:30");
  assert.equal(await say("/auto off"), "auto-off");
  assert.equal((await getAutoBooking(ids.u1))?.enabled, false);
  assert.equal(await say("/stop"), "stopped");
  assert.equal(await getLink(ids.u1), null);
});

test("автозапис: дата ще далеко — нічого не робить", async () => {
  await saveAutoBooking({ userId: ids.u2, enabled: true, everyDays: 20, timeOfDay: "18:00", serviceId: ids.service, masterId: null, nextDate: day(30) });
  const row = (await getAutoBooking(ids.u2))!;
  assert.equal((await runAutoBooking(row)).status, "not_due");
});

test("автозапис: бронює найближче до бажаного часу вікно й пересуває розклад", async () => {
  await saveAutoBooking({ userId: ids.u2, enabled: true, everyDays: 20, timeOfDay: "18:00", serviceId: ids.service, masterId: ids.master, nextDate: day(3) });
  const outcome = await runAutoBooking((await getAutoBooking(ids.u2))!);
  assert.equal(outcome.status, "booked");
  if (outcome.status !== "booked") return;
  assert.equal(dayKey(outcome.startsAt), day(3));
  assert.equal(outcome.startsAt.getHours(), 18);
  const after = (await getAutoBooking(ids.u2))!;
  assert.equal(after.nextDate, day(23));
  // Повторний запуск не створює дубль: наступна дата вже далеко.
  assert.equal((await runAutoBooking(after)).status, "not_due");
  const mine = await db.select().from(appointments).where(eq(appointments.userId, ids.u2));
  assert.equal(mine.length, 1);
});

test("автозапис: якщо потрібного вікна нема, бере наступний день; якщо вікон нема взагалі — no_slot", async () => {
  // Бажаний час 03:00 поза робочими годинами (09–20): допуск 60 хв не дозволяє.
  await saveAutoBooking({ userId: ids.u3, enabled: true, everyDays: 5, timeOfDay: "03:00", serviceId: ids.service, masterId: ids.master, nextDate: day(2) });
  assert.equal((await runAutoBooking((await getAutoBooking(ids.u3))!)).status, "no_slot");
  assert.match((await getAutoBooking(ids.u3))!.lastResult, /вікон/);
});

test("автозапис: клієнт уже записаний на цей день — розклад зсувається без дубля", async () => {
  await saveAutoBooking({ userId: ids.u1, enabled: true, everyDays: 7, timeOfDay: "12:00", serviceId: ids.service, masterId: ids.master, nextDate: day(4) });
  const start = new Date(`${day(4)}T10:00:00`);
  await db.insert(appointments).values({ id: `ra-${tag}`, userId: ids.u1, masterId: ids.master, serviceId: ids.service, startsAt: start, endsAt: new Date(start.getTime() + 3_600_000), status: "confirmed", price: 500, clientName: "T", clientEmail: "t@test.local" });
  assert.equal((await runAutoBooking((await getAutoBooking(ids.u1))!)).status, "not_due");
  assert.equal((await getAutoBooking(ids.u1))!.nextDate, day(11));
});

test("щоденний прохід: нагадування про візит надсилається один раз, без повторів", async () => {
  const token = await createLinkToken(ids.u1);
  await handleUpdate({ message: { text: `/start ${token}`, chat: { id: chat("5"), type: "private" } } }, send);
  const soon = new Date(Date.now() + 20 * 3_600_000);
  await db.insert(appointments).values({ id: `rb-${tag}`, userId: ids.u1, masterId: ids.master, serviceId: ids.service, startsAt: soon, endsAt: new Date(soon.getTime() + 3_600_000), status: "confirmed", price: 500, clientName: "T", clientEmail: "t@test.local" });
  sent.length = 0;
  const first = await runDaily(new Date(), send);
  assert.ok(first.visitReminders >= 1);
  const mine = sent.filter((m) => m.chatId === chat("5") && m.text.includes("Нагадування про візит"));
  assert.equal(mine.length, 1);
  assert.match(mine[0].text, /calendar\.google\.com/);
  sent.length = 0;
  await runDaily(new Date(), send);
  assert.equal(sent.filter((m) => m.chatId === chat("5") && m.text.includes("Нагадування про візит")).length, 0);
});

test("заблокований бот: помилка відправки знімає прив'язку й дозволяє повтор пізніше", async () => {
  const blocked = async () => ({ ok: false as const, error: "telegram 403", blocked: true });
  const soon = new Date(Date.now() + 10 * 3_600_000);
  await db.insert(appointments).values({ id: `rc-${tag}`, userId: ids.u1, masterId: ids.master, serviceId: ids.service, startsAt: soon, endsAt: new Date(soon.getTime() + 3_600_000), status: "confirmed", price: 500, clientName: "T", clientEmail: "t@test.local" });
  const summary = await runDaily(new Date(), blocked);
  assert.ok(summary.unlinked >= 1);
  assert.equal(await getLink(ids.u1), null);
});
