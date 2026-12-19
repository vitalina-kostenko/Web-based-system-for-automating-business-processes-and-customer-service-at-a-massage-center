import { test } from "node:test";
import assert from "node:assert/strict";
import { bestStreak, currentStreak, dayKey, lastDays, newMilestones, nextMilestone, shiftDay } from "../src/entities/habit/lib/streak.util";

test("дата за Києвом: о 23:30 UTC у Києві вже наступний день", () => {
  assert.equal(dayKey(new Date("2026-12-19T23:30:00Z")), "2026-12-20");
  assert.equal(dayKey(new Date("2026-06-30T20:59:00Z")), "2026-06-30");
  assert.equal(dayKey(new Date("2026-06-30T21:01:00Z")), "2026-07-01"); // літній час UTC+3
});

test("зсув дат через межу місяця й року", () => {
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
});

test("серія: дні поспіль, що закінчуються сьогодні", () => {
  assert.equal(currentStreak(["2026-12-17", "2026-12-18", "2026-12-19"], "2026-12-19"), 3);
});

test("серія: сьогодні ще не відмічено — серія від учора не обривається", () => {
  assert.equal(currentStreak(["2026-12-17", "2026-12-18"], "2026-12-19"), 2);
});

test("серія: пропущений день обнуляє", () => {
  assert.equal(currentStreak(["2026-12-16", "2026-12-17"], "2026-12-19"), 0);
  assert.equal(currentStreak(["2026-12-15", "2026-12-17", "2026-12-18", "2026-12-19"], "2026-12-19"), 3);
});

test("серія: дублікати дат (кілька звичок за день) рахуються як один день", () => {
  assert.equal(currentStreak(["2026-12-19", "2026-12-19", "2026-12-18"], "2026-12-19"), 2);
});

test("рекорд серії", () => {
  assert.equal(bestStreak(["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-10", "2026-01-11"]), 3);
  assert.equal(bestStreak([]), 0);
});

test("нагороди: 7 днів → 50 ₴, без повторної видачі; одразу кілька віх", () => {
  assert.deepEqual(newMilestones(6, []).map((m) => m.days), []);
  assert.deepEqual(newMilestones(7, []).map((m) => m.days), [7]);
  assert.deepEqual(newMilestones(7, [7]).map((m) => m.days), []);
  assert.deepEqual(newMilestones(30, []).map((m) => m.amount), [50, 300]);
  assert.equal(nextMilestone(8)?.days, 30);
  assert.equal(nextMilestone(150), null);
});

test("смужка останніх днів закінчується сьогодні", () => {
  assert.deepEqual(lastDays("2026-12-02", 3), ["2026-11-30", "2026-12-01", "2026-12-02"]);
});
