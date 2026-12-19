import { test } from "node:test";
import assert from "node:assert/strict";
import { moveItem, normalizeLayout, sanitizeLayout, toggleHidden, visibleOrder } from "../src/entities/dashboard-layout/lib/layout.util";

const all = ["a", "b", "c", "d"];

test("без збереженого розташування: порядок за замовчуванням, нічого не приховано", () => {
  assert.deepEqual(normalizeLayout(null, all), { order: all, hidden: [] });
});

test("нові віджети додаються в кінець, видалені відкидаються, дублікати прибираються", () => {
  assert.deepEqual(normalizeLayout({ order: ["c", "x", "a", "a"], hidden: ["x", "b", "b"] }, all), { order: ["c", "a", "b", "d"], hidden: ["b"] });
});

test("переміщення: на початок, у кінець, поза межами, невідомий id", () => {
  assert.deepEqual(moveItem(all, "c", 0), ["c", "a", "b", "d"]);
  assert.deepEqual(moveItem(all, "a", 99), ["b", "c", "d", "a"]);
  assert.deepEqual(moveItem(all, "d", -5), ["d", "a", "b", "c"]);
  assert.deepEqual(moveItem(all, "zzz", 1), all);
});

test("приховування й повернення", () => {
  const hidden = toggleHidden({ order: all, hidden: [] }, "b");
  assert.deepEqual(hidden.hidden, ["b"]);
  assert.deepEqual(visibleOrder(hidden), ["a", "c", "d"]);
  assert.deepEqual(toggleHidden(hidden, "b").hidden, []);
});

test("перевірка вхідних даних: чужі id, не масиви, не рядки й завеликі списки відхиляються", () => {
  assert.deepEqual(sanitizeLayout({ order: ["b", "a"], hidden: ["c"] }, all), { order: ["b", "a", "c", "d"], hidden: ["c"] });
  assert.equal(sanitizeLayout({ order: ["b", "evil"], hidden: [] }, all), null);
  assert.equal(sanitizeLayout({ order: "a", hidden: [] }, all), null);
  assert.equal(sanitizeLayout({ order: [1], hidden: [] }, all), null);
  assert.equal(sanitizeLayout(null, all), null);
  assert.equal(sanitizeLayout({ order: Array(60).fill("a"), hidden: [] }, all), null);
});
