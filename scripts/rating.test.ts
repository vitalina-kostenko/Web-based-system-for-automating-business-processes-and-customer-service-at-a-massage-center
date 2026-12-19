import assert from "node:assert/strict";
import test from "node:test";
import { summarizeRatings } from "../src/entities/review/lib/rating.util";

test("summarizeRatings: порожній список — без середнього", () => {
  assert.deepEqual(summarizeRatings([]), { total: 0, average: null });
});

test("summarizeRatings: зважене середнє за кількістю відгуків", () => {
  const result = summarizeRatings([
    { average: 5, total: 1 },
    { average: 4, total: 3 },
  ]);
  assert.equal(result.total, 4);
  assert.equal(result.average, 4.3);
});

test("summarizeRatings: ігнорує некоректні значення", () => {
  const result = summarizeRatings([
    { average: Number.NaN, total: 2 },
    { average: 5, total: 0 },
    { average: 3, total: 2 },
  ]);
  assert.deepEqual(result, { total: 2, average: 3 });
});
