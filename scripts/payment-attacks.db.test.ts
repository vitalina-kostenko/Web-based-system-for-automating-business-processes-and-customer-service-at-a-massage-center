import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { actionLimits, auditLog, db, notifications, orderItems, orders, partners, payments, products, user, walletTransactions } from "@/shared/models";
import { attachInvoice, createPayment, getPayment, type IPaymentGateway } from "@/entities/payment";
import { isBankPage } from "@/entities/payment/api/monobank.gateway";
import type { IInvoiceStatus } from "@/entities/payment/model/gateway.types";
import { getProduct } from "@/entities/shop";
import { getBalance } from "@/entities/wallet";
import { chargeTestCard, confirmTestCard } from "@/features/checkout/api/test-bank.service";
import { openInvoice, reconcilePayments, syncPayment } from "@/features/checkout/api/sync.service";
import { settleLatePayment, settlePayment } from "@/features/checkout/api/settle.service";
import { placeOrder } from "@/features/shop/api/shop.service";

const tag = randomUUID().slice(0, 8);
const users: string[] = [];
const paymentIds: string[] = [];
const productId = `atk-${tag}`;
const partnerId = `atk-partner-${tag}`;
const adminId = `atk-admin-${tag}`;
const card = (number: string) => ({ number, expiry: "12/34", cvc: "123" });
const load = async (id: string) => (await getPayment(id))!;

function newUser() {
  const id = `atk-${tag}-${users.length}`;
  users.push(id);

  return id;
}

async function pay(userId = newUser(), provider = "test") {
  process.env.PAYMENT_PROVIDER = provider;
  const id = await createPayment({ userId, purpose: "topup", amount: 500 });
  delete process.env.PAYMENT_PROVIDER;
  paymentIds.push(id);

  return { id, userId };
}

function bank(status: Partial<IInvoiceStatus>): IPaymentGateway {
  return {
    createInvoice: async () => ({ ref: `atk-${randomUUID()}`, pageUrl: "https://pay.mbnk.biz/x" }),
    getInvoice: async () => ({ state: "waiting", amount: 500, currency: 980, reference: paymentIds.at(-1)!, cardMask: null, failureReason: null, ...status }),
    removeInvoice: async () => undefined,
    acceptsPage: isBankPage,
    readWebhook: async () => null,
  };
}

before(async () => {
  await db.insert(user).values({ id: adminId, name: "Admin", email: `${adminId}@test.local`, role: "admin" });
  await db.insert(partners).values({ id: partnerId, name: `P ${tag}` });
  await db.insert(products).values({ id: productId, partnerId, name: `Oil ${tag}`, category: "oil", price: 100, stock: 10 });
});

after(async () => {
  const mine = await db.select({ id: orders.id }).from(orders).where(inArray(orders.userId, users));
  if (mine.length) await db.delete(orderItems).where(inArray(orderItems.orderId, mine.map((row) => row.id)));
  await db.delete(orders).where(inArray(orders.userId, users));
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, users));
  await db.delete(notifications).where(inArray(notifications.userId, [...users, adminId]));
  await db.delete(auditLog).where(inArray(auditLog.targetId, paymentIds));
  await db.delete(payments).where(inArray(payments.userId, users));
  await db.delete(actionLimits).where(inArray(actionLimits.key, users.map((id) => `card-declines:${id}`)));
  await db.delete(products).where(eq(products.id, productId));
  await db.delete(partners).where(eq(partners.id, partnerId));
  await db.delete(user).where(eq(user.id, adminId));
});

test("attack: parallel code guessing does not get more tries than the limit", async () => {
  const { id, userId } = await pay();
  await chargeTestCard(await load(id), card("4000002760003184"));
  const snapshot = await load(id);
  await Promise.all(Array.from({ length: 12 }, (_, index) => confirmTestCard(snapshot, String(index).padStart(6, "0"))));
  const late = await confirmTestCard(snapshot, "123456");
  assert.equal(late.ok, false);
  assert.equal(await getBalance(userId), 0);

  const exhausted = await pay();
  await chargeTestCard(await load(exhausted.id), card("4000002760003184"));
  const pending = await load(exhausted.id);
  await db.update(payments).set({ attempts: 5 }).where(eq(payments.id, exhausted.id));
  assert.equal((await confirmTestCard(pending, "123456")).ok, false, "a right code after the last try is refused");
});

test("attack: a bank page address changed in the database is not opened", async () => {
  const { id } = await pay(newUser(), "monobank");
  await attachInvoice(id, { ref: `phish-${tag}`, pageUrl: "https://pay.mbnk.biz/x" });
  await db.update(payments).set({ pageUrl: "https://mbnk.biz.evil.example/pay" }).where(eq(payments.id, id));
  await assert.rejects(openInvoice(await load(id), bank({})));
});

test("attack: money returned by the bank after payment does not pass unnoticed", async () => {
  const { id, userId } = await pay(newUser(), "monobank");
  await attachInvoice(id, { ref: `rev-${tag}`, pageUrl: "https://pay.mbnk.biz/x" });
  await syncPayment(await load(id), bank({ state: "paid" }));
  assert.equal(await getBalance(userId), 500);
  const reversed = bank({ state: "reversed" });
  await syncPayment(await load(id), reversed);
  await syncPayment(await load(id), reversed);
  const log = await db.select().from(auditLog).where(eq(auditLog.targetId, id));
  assert.equal(log.filter((row) => row.action === "payment.reversed").length, 1);
  const alerts = await db.select().from(notifications).where(eq(notifications.userId, adminId));
  assert.equal(alerts.length, 1);
});

test("attack: one client cannot hold the whole stock with unpaid orders", async () => {
  const buyer = newUser();
  await Promise.all(Array.from({ length: 6 }, () => placeOrder(buyer, { productId, quantity: 2, method: "card" })));
  const left = (await getProduct(productId))!.stock;
  assert.ok(left >= 6, `stock left ${left}`);
  const rows = await db.select().from(payments).where(eq(payments.userId, buyer));
  await db.update(payments).set({ createdAt: new Date(Date.now() - 40 * 60_000) }).where(eq(payments.userId, buyer));
  assert.ok(rows.length <= 2);
  await placeOrder(newUser(), { productId, quantity: 1, method: "card" });
  assert.equal((await getProduct(productId))!.stock, 9, "expired unpaid orders give the stock back on the next purchase");
});

test("attack: a repeated wrong amount does not flood the activity log", async () => {
  const { id } = await pay(newUser(), "monobank");
  await attachInvoice(id, { ref: `flood-${tag}`, pageUrl: "https://pay.mbnk.biz/x" });
  for (let i = 0; i < 5; i += 1) await syncPayment(await load(id), bank({ state: "paid", amount: 1 }));
  const log = await db.select().from(auditLog).where(eq(auditLog.targetId, id));
  assert.equal(log.filter((row) => row.action === "payment.mismatch").length, 1);
});

test("attack: a paid payment reset to pending in the database is not paid twice", async () => {
  const { id, userId } = await pay();
  await settlePayment(id, "paid");
  await db.update(payments).set({ status: "pending" }).where(eq(payments.id, id));
  await settlePayment(id, "paid");
  assert.equal(await getBalance(userId), 500);
});

test("attack: many abandoned payments do not block the daily check", async () => {
  const spammer = newUser();
  const old = new Date(Date.now() - 3 * 86_400_000);
  const ids = Array.from({ length: 150 }, () => `spam-${randomUUID()}`);
  await db.insert(payments).values(ids.map((id) => ({ id, userId: spammer, purpose: "topup" as const, amount: 1, provider: "test", createdAt: old })));
  await reconcilePayments();
  const left = (await db.select().from(payments).where(eq(payments.userId, spammer))).filter((row) => row.status === "pending");
  assert.equal(left.length, 0);
});

test("attack: a closed payment changed in the database is not returned to the wallet", async () => {
  const { id, userId } = await pay();
  await settlePayment(id, "cancelled");
  await db.update(payments).set({ amount: 90_000 }).where(eq(payments.id, id));
  assert.equal(await settleLatePayment(id), null);
  assert.equal(await getBalance(userId), 0);
  assert.equal((await load(id)).status, "cancelled");
});

test("attack: a cancelled payment cannot be settled as an ordinary one", async () => {
  const { id, userId } = await pay();
  await settlePayment(id, "cancelled");
  assert.equal(await settlePayment(id, "paid"), null);
  assert.equal(await getBalance(userId), 0);
});
