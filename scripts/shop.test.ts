import { test } from "node:test";
import assert from "node:assert/strict";
import { GIFT_MILESTONES, canAdvance, cancelOutcome, pendingGifts, safePartnerUrl } from "../src/entities/shop/lib/shop.util";

test("подарунки: лише за досягнуті й ще не отримані віхи", () => {
  assert.deepEqual(GIFT_MILESTONES, [30, 100]);
  assert.deepEqual(pendingGifts([7], []), []);
  assert.deepEqual(pendingGifts([7, 30], []), [30]);
  assert.deepEqual(pendingGifts([7, 30], [30]), []);
  assert.deepEqual(pendingGifts([7, 30, 100], [30]), [100]);
});

test("скасування: оплачене повертається, подарунок і неоплачене без повернення", () => {
  assert.deepEqual(cancelOutcome("paid", "wallet"), { allowed: true, refund: true });
  assert.deepEqual(cancelOutcome("ready", "card"), { allowed: true, refund: true });
  assert.deepEqual(cancelOutcome("awaiting_payment", "card"), { allowed: true, refund: false });
  assert.deepEqual(cancelOutcome("paid", "gift"), { allowed: true, refund: false });
  assert.equal(cancelOutcome("completed", "wallet").allowed, false);
  assert.equal(cancelOutcome("cancelled", "wallet").allowed, false);
});

test("статуси просуваються лише вперед", () => {
  assert.equal(canAdvance("paid", "ready"), true);
  assert.equal(canAdvance("ready", "completed"), true);
  assert.equal(canAdvance("paid", "completed"), false);
  assert.equal(canAdvance("completed", "ready"), false);
  assert.equal(canAdvance("awaiting_payment", "ready"), false);
});

test("партнерські посилання: тільки https", () => {
  assert.equal(safePartnerUrl("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(safePartnerUrl("http://example.com"), null);
  assert.equal(safePartnerUrl("javascript:alert(1)"), null);
  assert.equal(safePartnerUrl(""), null);
  assert.equal(safePartnerUrl(null), null);
  assert.equal(safePartnerUrl("не посилання"), null);
});
