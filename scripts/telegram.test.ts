import { test } from "node:test";
import assert from "node:assert/strict";
import { bookReminderKey, googleCalendarUrl, parseCommand, visitsToRemind } from "../src/entities/telegram/lib/telegram.util";
import { hashToken, newLinkToken, secretsMatch } from "../src/entities/telegram/lib/token.util";
import {
  bookingWindow, candidateDates, describeSchedule, initialNextDate, isValidEvery, nextAfterBooking, normalizeTime, parseTimeOfDay, pickSlot,
} from "../src/entities/auto-booking/lib/auto-booking.util";

const at = (h: number, m = 0, day = 20) => new Date(2026, 11, day, h, m);

test("команди бота", () => {
  const t = newLinkToken().token;
  assert.deepEqual(parseCommand(`/start ${t}`), { cmd: "start", token: t });
  assert.deepEqual(parseCommand("/start"), { cmd: "start", token: undefined });
  assert.deepEqual(parseCommand("/start bad token!"), { cmd: "start", token: undefined });
  assert.deepEqual(parseCommand("/help@calma_bot"), { cmd: "help" });
  assert.deepEqual(parseCommand("/auto"), { cmd: "auto", action: "show" });
  assert.deepEqual(parseCommand("/auto off"), { cmd: "auto", action: "off" });
  assert.deepEqual(parseCommand("/auto 20 18:00"), { cmd: "auto", action: "set", everyDays: 20, time: "18:00" });
  assert.deepEqual(parseCommand("/auto abc"), { cmd: "unknown" });
  assert.deepEqual(parseCommand("привіт"), { cmd: "unknown" });
});

test("токени: випадкові, хеш стабільний, секрет порівнюється точно", () => {
  const a = newLinkToken(), b = newLinkToken();
  assert.notEqual(a.token, b.token);
  assert.equal(hashToken(a.token), a.hash);
  assert.ok(a.token.length >= 16);
  assert.equal(secretsMatch("s3", "s3"), true);
  assert.equal(secretsMatch("s3", "s4"), false);
  assert.equal(secretsMatch("", "s3"), false);
  assert.equal(secretsMatch("s3", undefined), false);
});

test("посилання Google Календар містить подію й час UTC", () => {
  const url = new URL(googleCalendarUrl({ title: "Масаж · Calma", startsAt: new Date("2026-12-20T16:00:00Z"), endsAt: new Date("2026-12-20T17:00:00Z"), location: "Київ" }));
  assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/render");
  assert.equal(url.searchParams.get("action"), "TEMPLATE");
  assert.equal(url.searchParams.get("dates"), "20261220T160000Z/20261220T170000Z");
  assert.equal(url.searchParams.get("text"), "Масаж · Calma");
});

test("нагадування про візити: лише найближчі 36 год, без скасованих і вже надісланих", () => {
  const now = at(10, 0, 19);
  const v = (id: string, startsAt: Date, status = "confirmed") => ({ id, startsAt, status });
  const list = [v("a", at(9, 0, 20)), v("b", at(10, 0, 22)), v("c", at(9, 0, 20), "cancelled"), v("d", at(9, 0, 19)), v("e", at(12, 0, 20))];
  assert.deepEqual(visitsToRemind(list, now, new Set()).map((x) => x.id), ["a", "e"]);
  assert.deepEqual(visitsToRemind(list, now, new Set(["visit:a"])).map((x) => x.id), ["e"]);
});

test("«час записатись»: заздалегідь, потім раз на тиждень; нічого при записі чи автозаписі", () => {
  const base = { userId: "u", hasUpcoming: false, autoEnabled: false, dueKey: "2026-12-25" };
  assert.equal(bookReminderKey({ ...base, daysLeft: 5 }), null);
  assert.deepEqual(bookReminderKey({ ...base, daysLeft: 2 })?.kind, "soon");
  assert.equal(bookReminderKey({ ...base, daysLeft: 0 })?.kind, "due");
  const w0 = bookReminderKey({ ...base, daysLeft: -3 })?.key, w1 = bookReminderKey({ ...base, daysLeft: -8 })?.key;
  assert.notEqual(w0, w1);
  assert.equal(bookReminderKey({ ...base, daysLeft: -3 })?.key, bookReminderKey({ ...base, daysLeft: -6 })?.key);
  assert.equal(bookReminderKey({ ...base, daysLeft: 0, hasUpcoming: true }), null);
  assert.equal(bookReminderKey({ ...base, daysLeft: 0, autoEnabled: true }), null);
});

test("час і періодичність автозапису", () => {
  assert.deepEqual(parseTimeOfDay("9:05"), { hours: 9, minutes: 5 });
  assert.equal(parseTimeOfDay("24:00"), null);
  assert.equal(parseTimeOfDay("18:60"), null);
  assert.equal(normalizeTime("9:05"), "09:05");
  assert.equal(normalizeTime("abc"), null);
  assert.equal(isValidEvery(1), true);
  assert.equal(isValidEvery(60), true);
  assert.equal(isValidEvery(0), false);
  assert.equal(isValidEvery(61), false);
  assert.equal(isValidEvery(2.5), false);
  assert.equal(describeSchedule(1, "18:00"), "щодня о 18:00");
  assert.equal(describeSchedule(21, "18:00"), "кожні 21 день о 18:00");
  assert.equal(describeSchedule(3, "18:00"), "кожні 3 дні о 18:00");
  assert.equal(describeSchedule(12, "18:00"), "кожні 12 днів о 18:00");
});

test("вибір слота: найближчий до бажаного часу в межах години", () => {
  const slots = [at(9), at(10), at(17, 30), at(19, 30)];
  assert.deepEqual(pickSlot(slots, "18:00"), at(17, 30));
  assert.equal(pickSlot(slots, "13:00"), null);
  assert.deepEqual(pickSlot([at(17), at(19)], "18:00"), at(17)); // однакова відстань → раніший
  assert.equal(pickSlot([], "18:00"), null);
  assert.equal(pickSlot(slots, "xx"), null);
});

test("дати автозапису", () => {
  const now = new Date("2026-12-19T10:00:00Z");
  assert.equal(initialNextDate(null, 20, now), "2026-12-20");
  assert.equal(initialNextDate(new Date("2026-12-10T10:00:00Z"), 20, now), "2026-12-30");
  assert.equal(initialNextDate(new Date("2026-11-01T10:00:00Z"), 20, now), "2026-12-20"); // прострочено → завтра
  assert.equal(nextAfterBooking("2026-12-30", 20), "2027-01-19");
  assert.equal(bookingWindow("2026-12-22", now).due, true);
  assert.equal(bookingWindow("2027-01-30", now).due, false);
  assert.deepEqual(bookingWindow("2026-12-01", now), { effective: "2026-12-20", due: true });
  assert.deepEqual(candidateDates("2026-12-30"), ["2026-12-30", "2026-12-31", "2027-01-01"]);
});
