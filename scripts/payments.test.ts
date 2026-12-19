import { test } from "node:test";
import assert from "node:assert/strict";
import { computeReliability, isLateCancel } from "../src/entities/appointment/lib/reliability.util";
import { cancellationOutcome, isFreeFirstVisit, noShowOutcome, paymentOptions } from "../src/entities/appointment/lib/payment-rules.util";
import { packageSavings, sessionsCount } from "../src/entities/package/lib/package.util";
import { topupBonus } from "../src/entities/wallet/lib/topup.util";
import { summarizeClients } from "../src/entities/appointment/lib/clients.util";
import type { AppointmentStatus, AppointmentView } from "../src/entities/appointment/model/appointment.types";

const now = new Date("2026-12-19T12:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
const visit = (status: AppointmentStatus, extra: { lateCancel?: boolean; arrivedLate?: boolean; startsAt?: Date } = {}) => ({
  status,
  startsAt: extra.startsAt ?? daysAgo(10),
  lateCancel: extra.lateCancel ?? false,
  arrivedLate: extra.arrivedLate ?? false,
});

// ---- рейтинг надійності
test("рейтинг: новий клієнт без історії — надійний, 100 балів", () => {
  const r = computeReliability([], now);
  assert.equal(r.score, 100);
  assert.equal(r.tier, "reliable");
});

test("рейтинг: 3 вчасні візити без порушень — Топ-клієнт", () => {
  assert.equal(computeReliability([visit("completed"), visit("completed"), visit("completed")], now).tier, "top");
});

test("рейтинг: 2 візити — ще не топ", () => {
  assert.equal(computeReliability([visit("completed"), visit("completed")], now).tier, "reliable");
});

test("рейтинг: одне запізнення забирає титул топ, але лишає надійним", () => {
  const r = computeReliability([visit("completed"), visit("completed"), visit("completed", { arrivedLate: true })], now);
  assert.equal(r.score, 95);
  assert.equal(r.tier, "reliable");
  assert.equal(r.lateArrivals, 1);
});

test("рейтинг: пізнє скасування −10, вчасне скасування не рахується", () => {
  const r = computeReliability([visit("cancelled", { lateCancel: true }), visit("cancelled")], now);
  assert.equal(r.score, 90);
  assert.equal(r.lateCancels, 1);
});

test("рейтинг: неявка −25, дві неявки -> звичайний, три -> передоплата", () => {
  assert.equal(computeReliability([visit("no_show")], now).score, 75);
  assert.equal(computeReliability([visit("no_show"), visit("no_show")], now).tier, "regular");
  assert.equal(computeReliability([visit("no_show"), visit("no_show"), visit("no_show")], now).tier, "prepay");
});

test("рейтинг: бал не опускається нижче 0", () => {
  assert.equal(computeReliability(Array.from({ length: 6 }, () => visit("no_show")), now).score, 0);
});

test("рейтинг: порушення старші за рік не враховуються", () => {
  const r = computeReliability([visit("no_show", { startsAt: daysAgo(400) }), visit("completed"), visit("completed"), visit("completed")], now);
  assert.equal(r.tier, "top");
  assert.equal(r.noShows, 0);
});

test("рейтинг: запізнення на скасованому записі не рахується", () => {
  assert.equal(computeReliability([visit("cancelled", { arrivedLate: true })], now).score, 100);
});

test("пізнє скасування: межа 24 години", () => {
  assert.equal(isLateCancel(new Date(now.getTime() + 23 * 3_600_000), now), true);
  assert.equal(isLateCancel(new Date(now.getTime() + 25 * 3_600_000), now), false);
  assert.equal(isLateCancel(new Date(now.getTime() + 24 * 3_600_000), now), false);
});

// ---- способи оплати
const opts = (o: Partial<Parameters<typeof paymentOptions>[0]>) =>
  Object.fromEntries(
    paymentOptions({ price: 800, walletBalance: 0, packageCredits: 0, tier: "reliable", ...o }).map((x) => [x.method, x.available]),
  );

test("оплата: без грошей і пакета доступні картка та на місці", () => {
  assert.deepEqual(opts({}), { package: false, wallet: false, card: true, onsite: true });
});

test("оплата: гаманець доступний рівно від ціни", () => {
  assert.equal(opts({ walletBalance: 799 }).wallet, false);
  assert.equal(opts({ walletBalance: 800 }).wallet, true);
});

test("оплата: пакет доступний за наявності сеансів", () => {
  assert.equal(opts({ packageCredits: 1 }).package, true);
});

test("оплата: клієнт із неявками не може платити на місці", () => {
  assert.equal(opts({ tier: "prepay" }).onsite, false);
  assert.equal(opts({ tier: "prepay" }).card, true);
});

test("оплата: безкоштовний візит — без картки, на місці навіть при передоплаті", () => {
  const o = opts({ price: 0, tier: "prepay" });
  assert.equal(o.card, false);
  assert.equal(o.onsite, true);
  assert.equal(o.wallet, true);
});

test("перша консультація лікаря безкоштовна лише вперше", () => {
  assert.equal(isFreeFirstVisit(["consultation", "free_first"], 0), true);
  assert.equal(isFreeFirstVisit(["consultation", "free_first"], 1), false);
  assert.equal(isFreeFirstVisit(["consultation"], 0), false);
});

// ---- скасування
const base = { price: 800, startsAt: new Date(now.getTime() + 48 * 3_600_000), byOwner: true, now };

test("скасування: оплачене з гаманця — повне повернення", () => {
  assert.deepEqual(cancellationOutcome({ ...base, paymentStatus: "paid", paymentMethod: "wallet" }), {
    lateCancel: false,
    refundToWallet: 800,
    returnCredit: false,
  });
});

test("скасування: оплачене карткою — гроші на гаманець", () => {
  assert.equal(cancellationOutcome({ ...base, paymentStatus: "paid", paymentMethod: "card" }).refundToWallet, 800);
});

test("скасування: пакет — сеанс повертається, грошей немає", () => {
  const r = cancellationOutcome({ ...base, paymentStatus: "paid", paymentMethod: "package" });
  assert.equal(r.returnCredit, true);
  assert.equal(r.refundToWallet, 0);
});

test("скасування: неоплачений — нічого не повертаємо", () => {
  const r = cancellationOutcome({ ...base, paymentStatus: "unpaid", paymentMethod: "onsite" });
  assert.equal(r.refundToWallet, 0);
  assert.equal(r.returnCredit, false);
});

test("скасування: вже повернений платіж не повертається вдруге", () => {
  assert.equal(cancellationOutcome({ ...base, paymentStatus: "refunded", paymentMethod: "wallet" }).refundToWallet, 0);
});

test("скасування клієнтом менш ніж за добу — пізнє, але гроші повертаються", () => {
  const r = cancellationOutcome({ ...base, startsAt: new Date(now.getTime() + 3_600_000), paymentStatus: "paid", paymentMethod: "wallet" });
  assert.equal(r.lateCancel, true);
  assert.equal(r.refundToWallet, 800);
});

test("скасування майстром менш ніж за добу не шкодить клієнту", () => {
  assert.equal(
    cancellationOutcome({ ...base, byOwner: false, startsAt: new Date(now.getTime() + 3_600_000), paymentStatus: "unpaid", paymentMethod: "onsite" }).lateCancel,
    false,
  );
});

// ---- неявка
test("неявка: не можна до початку візиту", () => {
  assert.deepEqual(noShowOutcome({ paymentStatus: "unpaid", price: 800, startsAt: new Date(now.getTime() + 60_000), now }), { allowed: false, penalty: 0 });
});

test("неявка: неоплачений візит списується повністю", () => {
  assert.deepEqual(noShowOutcome({ paymentStatus: "unpaid", price: 800, startsAt: daysAgo(0), now }), { allowed: true, penalty: 800 });
});

test("неявка: оплачений наперед — додаткового списання немає", () => {
  assert.equal(noShowOutcome({ paymentStatus: "paid", price: 800, startsAt: daysAgo(1), now }).penalty, 0);
});

// ---- пакети
const items = [
  { serviceId: "a", serviceName: "A", quantity: 6, unitPrice: 800 },
  { serviceId: "b", serviceName: "B", quantity: 1, unitPrice: 600 },
];

test("пакет: економія від суми окремих цін", () => {
  assert.deepEqual(packageSavings(items, 4500), { regular: 5400, saved: 900, percent: 17 });
  assert.equal(sessionsCount(items), 7);
});

test("пакет: дорожчий за окремі процедури — економія 0, не від'ємна", () => {
  assert.deepEqual(packageSavings(items, 6000), { regular: 5400, saved: 0, percent: 0 });
});

test("пакет: порожній — без ділення на нуль", () => {
  assert.deepEqual(packageSavings([], 100), { regular: 0, saved: 0, percent: 0 });
});

// ---- бонус за поповнення
test("бонус: до 3000 ₴ немає, від 3000 ₴ +5% з округленням", () => {
  assert.equal(topupBonus(2999), 0);
  assert.equal(topupBonus(3000), 150);
  assert.equal(topupBonus(4321), 216);
});

// ---- база клієнтів
test("клієнти: неявка не рахується як візит, рейтинг рахується", () => {
  const row = (status: AppointmentStatus): AppointmentView => ({
    id: Math.random().toString(36), clientId: "c", serviceId: "s", masterId: "m", clientName: "К", clientEmail: "k@x", serviceName: "М", masterName: "О",
    startsAt: daysAgo(3), endsAt: daysAgo(3), status, price: 800, paymentStatus: "paid", paymentMethod: "wallet", arrivedLate: false, lateCancel: false,
  });
  const [client] = summarizeClients([row("completed"), row("no_show")], now);
  assert.equal(client.visits, 1);
  assert.equal(client.reliability.noShows, 1);
  assert.equal(client.reliability.score, 75);
});
