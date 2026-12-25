import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { buildPayroll, rateFor } from "@/entities/payroll/lib/payroll.util";
import { normalizeGiftCode } from "@/entities/certificate/lib/gift-code.util";
import { buildXlsx, columnName } from "@/shared/utils/xlsx.util";

const rates = [
  { masterId: "a", fromMonth: "2026-10", percent: 40 },
  { masterId: "a", fromMonth: "2026-12", percent: 50 },
];

const visit = (month: string, price: number, status = "completed", masterId = "a") => ({ masterId, masterName: masterId.toUpperCase(), status, startsAt: new Date(`${month}-15T10:00:00`), price });

test("a rate works from its month and does not change earlier months", () => {
  assert.equal(rateFor(rates, "a", "2026-09"), null);
  assert.equal(rateFor(rates, "a", "2026-10"), 40);
  assert.equal(rateFor(rates, "a", "2026-11"), 40);
  assert.equal(rateFor(rates, "a", "2027-01"), 50);
  assert.equal(rateFor(rates, "b", "2026-12"), null);
});

test("pay counts only completed visits and uses the rate of each visit's month", () => {
  const rows = buildPayroll([visit("2026-11", 1000), visit("2026-12", 1001), visit("2026-12", 900, "no_show"), visit("2026-12", 700, "cancelled"), visit("2026-12", 500, "completed", "b")], rates);
  assert.deepEqual(rows, [
    { masterId: "a", name: "A", visits: 2, revenue: 2001, pay: 901 },
    { masterId: "b", name: "B", visits: 1, revenue: 500, pay: 0 },
  ]);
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
