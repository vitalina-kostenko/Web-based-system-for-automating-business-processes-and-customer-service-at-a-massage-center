import { test } from "node:test";
import assert from "node:assert/strict";
import { recommendServices } from "../src/entities/service/lib/recommend.util";
import { buildReminders, monthWeeks, planNextVisit } from "../src/entities/appointment/lib/visit-plan.util";
import { buildIcs } from "../src/entities/appointment/lib/ics.util";

const services = [
  { id: "back", name: "Класичний масаж спини", category: "Класичний", tags: ["pain", "stress", "medium"] },
  { id: "sport", name: "Спортивний масаж", category: "Спорт", tags: ["recovery", "pain", "strong"] },
  { id: "relax", name: "Релакс з ароматерапією", category: "Релаксація", tags: ["stress", "sleep", "soft"] },
  { id: "consult", name: "Консультація", category: "Консультація", tags: ["consultation"] },
  { id: "legacy", name: "Новий релакс", category: "Релаксація", tags: [] },
];

test("рекомендації: більше збігів цілей вище, консультація не потрапляє", () => {
  const picks = recommendServices(services, { goals: ["stress", "sleep"], intensity: "soft" });
  assert.deepEqual(
    picks.map((p) => p.service.id),
    ["legacy", "relax", "back"],
  );
  assert.deepEqual(picks[1].matchedGoals, ["stress", "sleep"]);
  assert.ok(!picks.some((p) => p.service.id === "consult"));
});

test("рекомендації: послуга без тегів отримує теги за категорією", () => {
  const picks = recommendServices([services[4]], { goals: ["sleep"], intensity: "strong" });
  assert.equal(picks.length, 1);
  assert.equal(picks[0].intensityMatch, false);
});

test("рекомендації: без збігу цілей порожньо", () => {
  assert.equal(recommendServices(services, { goals: ["skin"], intensity: "soft" }).length, 0);
});

const now = new Date(2026, 11, 19, 12, 0);
const visit = (id: string, daysFromNow: number, status: "completed" | "confirmed" | "pending" | "cancelled") => ({
  id,
  status,
  serviceName: "Масаж",
  startsAt: new Date(2026, 11, 19 + daysFromNow, 10, 0),
});

test("план: дата рахується від останнього візиту", () => {
  const plan = planNextVisit([visit("a", -10, "completed")], 14, now);
  assert.equal(plan.daysLeft, 4);
  assert.equal(plan.dueDate.getDate(), 23);
  assert.equal(plan.upcoming, undefined);
});

test("план: від майбутнього запису, скасовані ігноруються", () => {
  const plan = planNextVisit([visit("a", -10, "completed"), visit("b", 3, "confirmed"), visit("c", 1, "cancelled")], 7, now);
  assert.equal(plan.upcoming?.id, "b");
  assert.equal(plan.daysLeft, 10);
});

test("план: без візитів радимо сьогодні", () => {
  assert.equal(planNextVisit([], 30, now).daysLeft, 0);
});

test("нагадування: немає відповідей -> пропозиція опитування", () => {
  const items = buildReminders({ visits: [], preferences: null, now });
  assert.deepEqual(items.map((i) => i.id), ["onboarding"]);
});

test("нагадування: прострочений сеанс і запис на сьогодні", () => {
  const prefs = { frequencyDays: 7, reminders: true };
  const overdue = buildReminders({ visits: [visit("a", -20, "completed")], preferences: prefs, now });
  assert.equal(overdue[0].id, "next-visit");
  assert.equal(overdue[0].tone, "warn");
  assert.match(overdue[0].href ?? "", /date=2026-12-19$/);

  const tomorrow = buildReminders({ visits: [visit("b", 1, "pending")], preferences: prefs, now });
  assert.deepEqual(tomorrow.map((i) => i.id), ["upcoming-b"]);
  assert.match(tomorrow[0].title, /^Завтра/);
});

test("нагадування: вимкнені -> лише про створені записи", () => {
  const items = buildReminders({ visits: [visit("a", -20, "completed")], preferences: { frequencyDays: 7, reminders: false }, now });
  assert.equal(items.length, 0);
});

test("календар: тиждень з понеділка, грудень 2026", () => {
  const weeks = monthWeeks(2026, 11);
  assert.equal(weeks[0][0].date.getDate(), 30); // пн 30 листопада
  assert.equal(weeks[0][1].date.getDate(), 1);
  assert.ok(weeks.every((w) => w.length === 7));
  assert.equal(weeks.flat().filter((d) => d.inMonth).length, 31);
});

test("ics: подія з двома нагадуваннями й екрануванням", () => {
  const ics = buildIcs({
    id: "x1",
    title: "Масаж, спина; шия",
    startsAt: new Date(Date.UTC(2026, 11, 20, 8, 0)),
    endsAt: new Date(Date.UTC(2026, 11, 20, 9, 0)),
    now: new Date(Date.UTC(2026, 11, 19, 0, 0)),
  });
  assert.match(ics, /DTSTART:20261220T080000Z/);
  assert.match(ics, /SUMMARY:Масаж\\, спина\\; шия/);
  assert.equal(ics.match(/BEGIN:VALARM/g)?.length, 2);
  assert.ok(ics.includes("\r\n"));
});
