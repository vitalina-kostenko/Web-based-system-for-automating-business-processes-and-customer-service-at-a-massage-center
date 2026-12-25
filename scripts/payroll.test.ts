import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { buildPayroll, fullPrice, rateFor } from "@/entities/payroll/lib/payroll.util";
import { normalizeGiftCode } from "@/entities/certificate/lib/gift-code.util";
import { buildXlsx, columnName } from "@/shared/utils/xlsx.util";

const rates = [
  { masterId: "a", fromMonth: "2026-10", percent: 40 },
  { masterId: "a", fromMonth: "2026-12", percent: 50 },
];

const visit = (month: string, price: number, full = price, masterId = "a") => ({ masterId, masterName: masterId.toUpperCase(), startsAt: new Date(`${month}-15T10:00:00`), price, fullPrice: full });

test("a rate works from its month and does not change earlier months", () => {
  assert.equal(rateFor(rates, "a", "2026-09"), null);
  assert.equal(rateFor(rates, "a", "2026-10"), 40);
  assert.equal(rateFor(rates, "a", "2026-11"), 40);
  assert.equal(rateFor(rates, "a", "2027-01"), 50);
  assert.equal(rateFor(rates, "b", "2026-12"), null);
});

test("pay uses the full price and the rate of each visit's month", () => {
  const rows = buildPayroll([visit("2026-11", 900, 1000), visit("2026-12", 0, 1001), visit("2026-12", 500, 500, "b")], rates);
  assert.deepEqual(rows, [
    { masterId: "a", name: "A", visits: 2, revenue: 900, base: 2001, pay: 901 },
    { masterId: "b", name: "B", visits: 1, revenue: 500, base: 500, pay: 0 },
  ]);
});

test("the full price is restored from discounts, also after the service price has changed", () => {
  const parts = { price: 1000, discountPercent: 0, promoDiscount: 0, servicePrice: 1000 };
  assert.equal(fullPrice(parts), 1000);
  assert.equal(fullPrice({ ...parts, price: 855, discountPercent: 5, promoDiscount: 95 }), 1000, "loyalty and promo code");
  assert.equal(fullPrice({ ...parts, price: 0 }), 1000, "free first visit");
  assert.equal(fullPrice({ ...parts, price: 0, promoDiscount: 800, servicePrice: 1500 }), 800, "a promo code covered everything");
  assert.equal(fullPrice({ ...parts, price: 900, discountPercent: 10, servicePrice: 1500 }), 1000, "the old price stays");
  assert.equal(fullPrice({ ...parts, price: 664, discountPercent: 5, servicePrice: 699 }), 699, "no rounding error");
});

test("the Excel file keeps text as text and escapes it", () => {
  assert.deepEqual([0, 25, 26, 27, 702].map(columnName), ["A", "Z", "AA", "AB", "AAA"]);
  const file = buildXlsx([{ name: "A/B", widths: [10], rows: [["Head"], ["=1+1 <b>&\u0001"], [5]], moneyColumns: [0] }]);
  const start = file.indexOf("xl/worksheets/sheet1.xml") + "xl/worksheets/sheet1.xml".length;
  const xml = inflateRawSync(file.subarray(start)).toString();
  assert.match(xml, /t="inlineStr"><is><t xml:space="preserve">=1\+1 &lt;b&gt;&amp;<\/t>/);
  assert.match(xml, /<v>5<\/v>/);
});

test("a gift code is read in any spelling", () => {
  assert.equal(normalizeGiftCode(" calma-ab23 cd45-ef67 "), "CALMA-AB23-CD45-EF67");
  assert.equal(normalizeGiftCode("AB23CD45EF67"), "CALMA-AB23-CD45-EF67");
  assert.equal(normalizeGiftCode("AB23"), null);
});
