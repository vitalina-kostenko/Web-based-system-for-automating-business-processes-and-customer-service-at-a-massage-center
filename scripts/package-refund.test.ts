import { test } from "node:test";
import assert from "node:assert/strict";
import { packageRefund } from "../src/entities/package/lib/package.util";

const credit = (total: number, used: number, unitPrice: number) => ({ total, used, unitPrice });

test("повернення: нічого не використано - повертається вся сума", () => {
  assert.equal(packageRefund(6000, [credit(8, 0, 1000)]), 6000);
});

test("повернення: 1 з 8 використано - сім восьмих суми", () => {
  assert.equal(packageRefund(6400, [credit(8, 1, 1000)]), 5600);
});

test("повернення: усе використано - нуль", () => {
  assert.equal(packageRefund(6000, [credit(8, 8, 1000)]), 0);
});

test("повернення: різні послуги зважуються за звичайною ціною", () => {
  // 1 з 2 консультацій (600) і 3 з 6 масажів (1000): лишилось 600 + 3000 з 7200
  assert.equal(packageRefund(7200, [credit(2, 1, 600), credit(6, 3, 1000)]), 3600);
});

test("повернення: знижка пакета зберігається пропорційно (платили 4000 замість 6000)", () => {
  assert.equal(packageRefund(4000, [credit(6, 2, 1000)]), Math.round((4000 * 4) / 6));
});

test("повернення: ніколи не перевищує сплачену суму", () => {
  assert.equal(packageRefund(100, [credit(1, 0, 1000)]), 100);
});

test("повернення: порожній пакет або нульові ціни - нуль, без ділення на нуль", () => {
  assert.equal(packageRefund(1000, []), 0);
  assert.equal(packageRefund(1000, [credit(3, 0, 0)]), 0);
});

test("повернення: used більше за total не дає від'ємної суми", () => {
  assert.equal(packageRefund(1000, [credit(2, 5, 500)]), 0);
});

test("повернення: сума завжди ціла", () => {
  assert.ok(Number.isInteger(packageRefund(1000, [credit(3, 1, 333)])));
});
