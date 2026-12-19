import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { eq } from "drizzle-orm";
import { db, habitRewards, orders, partners, products, walletTransactions } from "../src/shared/lib/db";
import { createPayment } from "../src/entities/payment";
import { getBalance } from "../src/entities/wallet";
import { advanceOrder, cancelOrder, claimGift, orderStatus, placeOrder, stockOf } from "../src/features/shop/api/shop.service";
import { settlePayment } from "../src/features/checkout/api/settle.service";

const tag = randomUUID().slice(0, 6);
const partnerId = `tp-${tag}`;
const pid = (n: string) => `t-${tag}-${n}`;
const users: string[] = [];
const newUser = async (balance = 0) => {
  const id = `su-${randomUUID().slice(0, 8)}`;
  users.push(id);
  if (balance) await db.insert(walletTransactions).values({ id: randomUUID(), userId: id, amount: balance, kind: "topup", description: "t" });
  return id;
};

before(async () => {
  await db.insert(partners).values({ id: partnerId, name: "Тест", demo: true });
  await db.insert(products).values([
    { id: pid("a"), partnerId, name: "A", category: "oil", price: 100, stock: 3, giftable: true },
    { id: pid("b"), partnerId, name: "B", category: "candle", price: 200, stock: 10, giftable: false },
  ]);
});
after(async () => {
  for (const u of users) {
    await db.delete(orders).where(eq(orders.userId, u));
    await db.delete(walletTransactions).where(eq(walletTransactions.userId, u));
    await db.delete(habitRewards).where(eq(habitRewards.userId, u));
  }
  await db.delete(partners).where(eq(partners.id, partnerId));
});

test("покупка з гаманця: списання, склад, статус paid", async () => {
  const u = await newUser(500);
  const r = await placeOrder(u, { productId: pid("a"), quantity: 2, method: "wallet" });
  assert.equal(r.ok, true);
  assert.equal(await getBalance(u), 300);
  assert.equal(await stockOf(pid("a")), 1);
  if (r.ok) assert.equal(await orderStatus(r.orderId, u), "paid");
  if (r.ok) await cancelOrder(u, r.orderId);
});

test("не вистачає коштів: нічого не списано і склад цілий", async () => {
  const u = await newUser(50);
  const before = await stockOf(pid("b"));
  const r = await placeOrder(u, { productId: pid("b"), quantity: 1, method: "wallet" });
  assert.equal(r.ok, false);
  assert.equal(await getBalance(u), 50);
  assert.equal(await stockOf(pid("b")), before);
});

test("склад: більше, ніж є, купити не можна; одночасні покупки не дають мінус", async () => {
  const stock = await stockOf(pid("a"));
  const buyers = await Promise.all(Array.from({ length: stock + 3 }, () => newUser(1000)));
  const results = await Promise.all(buyers.map((u) => placeOrder(u, { productId: pid("a"), quantity: 1, method: "wallet" })));
  assert.equal(results.filter((r) => r.ok).length, stock);
  assert.equal(await stockOf(pid("a")), 0);
  for (const [i, r] of results.entries()) if (r.ok) await cancelOrder(buyers[i], r.orderId);
  assert.equal(await stockOf(pid("a")), stock);
});

test("кількість поза 1–5 відхиляється", async () => {
  const u = await newUser(5000);
  assert.equal((await placeOrder(u, { productId: pid("b"), quantity: 0, method: "wallet" })).ok, false);
  assert.equal((await placeOrder(u, { productId: pid("b"), quantity: 6, method: "wallet" })).ok, false);
  assert.equal((await placeOrder(u, { productId: pid("b"), quantity: 1.5, method: "wallet" })).ok, false);
});

test("скасування повертає гроші й склад один раз, повторне скасування відхиляється", async () => {
  const u = await newUser(400);
  const start = await stockOf(pid("b"));
  const r = await placeOrder(u, { productId: pid("b"), quantity: 2, method: "wallet" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(await getBalance(u), 0);
  assert.equal((await cancelOrder(u, r.orderId)).ok, true);
  assert.equal(await getBalance(u), 400);
  assert.equal(await stockOf(pid("b")), start);
  assert.equal((await cancelOrder(u, r.orderId)).ok, false);
  assert.equal(await getBalance(u), 400);
});

test("чуже замовлення скасувати не можна", async () => {
  const owner = await newUser(300);
  const other = await newUser();
  const r = await placeOrder(owner, { productId: pid("b"), quantity: 1, method: "wallet" });
  if (!r.ok) return assert.fail();
  assert.equal((await cancelOrder(other, r.orderId)).ok, false);
  assert.equal(await orderStatus(r.orderId, owner), "paid");
});

test("картка: товар резервується, успішна оплата → paid, невдала → склад повертається", async () => {
  const u = await newUser();
  const start = await stockOf(pid("b"));
  const r = await placeOrder(u, { productId: pid("b"), quantity: 1, method: "card" });
  if (!r.ok) return assert.fail();
  assert.equal(await stockOf(pid("b")), start - 1);
  assert.equal(await orderStatus(r.orderId, u), "awaiting_payment");
  const payId = await createPayment({ userId: u, purpose: "order", amount: 200, refId: r.orderId });
  await settlePayment(payId, "paid");
  await settlePayment(payId, "paid"); // повтор нічого не змінює
  assert.equal(await orderStatus(r.orderId, u), "paid");
  assert.equal(await getBalance(u), 0);

  const r2 = await placeOrder(u, { productId: pid("b"), quantity: 1, method: "card" });
  if (!r2.ok) return assert.fail();
  const pay2 = await createPayment({ userId: u, purpose: "order", amount: 200, refId: r2.orderId });
  await settlePayment(pay2, "failed");
  assert.equal(await orderStatus(r2.orderId, u), "cancelled");
  assert.equal(await stockOf(pid("b")), start - 1);
});

test("оплата карткою після скасування замовлення повертається на гаманець", async () => {
  const u = await newUser();
  const r = await placeOrder(u, { productId: pid("b"), quantity: 1, method: "card" });
  if (!r.ok) return assert.fail();
  const payId = await createPayment({ userId: u, purpose: "order", amount: 200, refId: r.orderId });
  assert.equal((await cancelOrder(u, r.orderId)).ok, true);
  await settlePayment(payId, "paid");
  assert.equal(await getBalance(u), 200);
});

test("подарунок: лише за заслужену віху, лише з подарункових товарів, один раз", async () => {
  const u = await newUser();
  assert.equal((await claimGift(u, { milestone: 30, productId: pid("a") })).ok, false); // ще не заслужено
  await db.insert(habitRewards).values({ userId: u, milestone: 30, amount: 300 });
  assert.equal((await claimGift(u, { milestone: 30, productId: pid("b") })).ok, false); // не подарунковий
  assert.equal((await claimGift(u, { milestone: 100, productId: pid("a") })).ok, false); // інша віха
  const both = await Promise.all([claimGift(u, { milestone: 30, productId: pid("a") }), claimGift(u, { milestone: 30, productId: pid("a") })]);
  assert.equal(both.filter((r) => r.ok).length, 1);
  assert.equal((await claimGift(u, { milestone: 30, productId: pid("a") })).ok, false);
  assert.equal(await getBalance(u), 0);
});

test("видача: paid → ready → completed, пропускати кроки не можна; видане не скасувати", async () => {
  const u = await newUser(300);
  const r = await placeOrder(u, { productId: pid("b"), quantity: 1, method: "wallet" });
  if (!r.ok) return assert.fail();
  const admin = { id: "adm", name: "Адмін", role: "admin" };
  assert.equal(await advanceOrder(admin, r.orderId, "completed"), null);
  assert.ok(await advanceOrder(admin, r.orderId, "ready"));
  assert.ok(await advanceOrder(admin, r.orderId, "completed"));
  assert.equal((await cancelOrder(u, r.orderId)).ok, false);
});
