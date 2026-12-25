import { test } from "node:test";
import assert from "node:assert/strict";
import { hrefWith, inDates, matchesText, readFilters, shownCount } from "@/shared/utils/filters.util";
import { analyticsPeriod } from "@/modules/admin-analytics/analytics-period.util";
import { promoState } from "@/modules/admin-promos/promo-state.util";
import { filterClients } from "@/modules/admin-clients/client-filters.util";
import { appointmentTab } from "@/modules/appointments/appointment-filters.service";
import type { IAppointmentView, IClientSummary } from "@/entities/appointment";

const now = new Date("2026-12-25T15:00:00");

test("filters are read from the address and written back", () => {
  assert.deepEqual(readFilters({ q: ["  anna ", "x"], city: "", tab: "past", none: undefined }), { q: "anna", tab: "past" });
  assert.equal(readFilters({ q: "a".repeat(500) }).q.length, 100);
  assert.equal(hrefWith("/x", { q: "a b", tab: "past" }, { tab: undefined, show: "60" }), "/x?q=a+b&show=60");
  assert.equal(hrefWith("/x", {}, {}), "/x");
  assert.deepEqual([shownCount({}, 30), shownCount({ show: "60" }, 30), shownCount({ show: "-5" }, 30), shownCount({ show: "abc" }, 30), shownCount({ show: "99999999" }, 30)], [30, 60, 30, 30, 5000]);
});

test("search ignores case, word order and the kind of apostrophe", () => {
  assert.ok(matchesText("\u043a\u043e\u0432\u0430\u043b\u044c \u041e\u041b\u0415\u041d\u0410", "\u041e\u043b\u0435\u043d\u0430 \u041a\u043e\u0432\u0430\u043b\u044c"));
  assert.ok(matchesText("\u0432'\u044f\u0447", "\u0412\u2019\u044f\u0447\u0435\u0441\u043b\u0430\u0432"));
  assert.ok(!matchesText("anna", "Olena", null));
  assert.ok(matchesText(undefined, "x"));
  assert.deepEqual([inDates("2026-12-05", "2026-12-05", "2026-12-05"), inDates("2026-12-06", undefined, "2026-12-05"), inDates("2026-12-06", undefined, undefined)], [true, false, true]);
});

test("the analytics period takes whole days and survives a wrong address", () => {
  assert.equal(analyticsPeriod({}, now).days, 30);
  assert.equal(analyticsPeriod({ period: "7" }, now).days, 7);
  assert.equal(analyticsPeriod({ period: "9999" }, now).days, 30);
  const own = analyticsPeriod({ period: "custom", from: "2026-12-01", to: "2026-12-10" }, now);
  assert.deepEqual([own.start, own.end, own.days], [new Date("2026-12-01T00:00:00"), new Date("2026-12-10T23:59:59"), 10]);
  assert.deepEqual(analyticsPeriod({ period: "custom", from: "2026-12-25", to: "2027-05-01" }, now), { start: new Date("2026-12-25T00:00:00"), end: now, days: 1 });
  assert.equal(analyticsPeriod({ period: "custom", from: "2026-12-20", to: "2026-12-01" }, now).days, 1);
  assert.equal(analyticsPeriod({ period: "custom", from: "bad" }, now).days, 30);
  assert.equal(analyticsPeriod({ period: "custom", to: "2020-01-05" }, now).days, 1);
});

test("a promo code has one status", () => {
  const promo = { active: true, expiresAt: null, maxUses: 5, usedCount: 1 };
  assert.deepEqual(
    [promo, { ...promo, active: false }, { ...promo, expiresAt: new Date("2026-12-01") }, { ...promo, usedCount: 5 }].map((item) => promoState(item, now)),
    ["active", "disabled", "expired", "used"],
  );
});

test("clients are found by text, reliability and visits, and sorted", () => {
  const client = (name: string, spent: number, last: string | null, next: string | null): IClientSummary => ({
    clientId: name, email: `${name}@test.local`, name, visits: 1, spent, lastVisit: last ? new Date(last) : null, nextVisit: next ? new Date(next) : null,
    reliability: { tier: name === "Bob" ? "prepay" : "top", score: 1 } as IClientSummary["reliability"],
  });

  const all = [client("Anna", 10, "2026-12-20", null), client("Bob", 30, "2026-01-01", null), client("Cleo", 20, "2026-01-01", "2026-12-30")];
  const names = (filters: Record<string, string>) => filterClients([...all], filters, now).map((item) => item.name);
  assert.deepEqual(names({ visits: "away" }), ["Bob"]);
  assert.deepEqual(names({ visits: "upcoming" }), ["Cleo"]);
  assert.deepEqual(names({ tier: "prepay" }), ["Bob"]);
  assert.deepEqual(names({ sort: "spent" }), ["Bob", "Cleo", "Anna"]);
  assert.deepEqual(names({ q: "cleo@", visits: "constructor" }), ["Cleo"]);
});

test("every booking belongs to exactly one tab", () => {
  const item = (status: string, endsAt: string) => ({ status, endsAt: new Date(endsAt) }) as IAppointmentView;
  assert.equal(appointmentTab(item("confirmed", "2026-12-26"), now), "upcoming");
  assert.equal(appointmentTab(item("confirmed", "2026-12-24"), now), "past");
  assert.equal(appointmentTab(item("completed", "2026-12-26"), now), "past");
  assert.equal(appointmentTab(item("cancelled", "2026-12-24"), now), "cancelled");
});
