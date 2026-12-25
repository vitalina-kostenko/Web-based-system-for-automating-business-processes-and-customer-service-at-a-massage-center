import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { actionLimits, auditLog, db, notifications, payments, walletTransactions } from "@/shared/models";
import { attachInvoice, createPayment, getPayment, type IPaymentGateway } from "@/entities/payment";
import type { IInvoiceStatus } from "@/entities/payment/model/gateway.types";
import { getBalance } from "@/entities/wallet";
import { chargeTestCard, confirmTestCard } from "@/features/checkout/api/test-bank.service";
import { cancelPayment, closeIfExpired, openInvoice, reconcilePayments, syncPayment } from "@/features/checkout/api/sync.service";
import { retryPayment } from "@/features/checkout/api/retry.service";
import { settlePayment } from "@/features/checkout/api/settle.service";

const tag = randomUUID().slice(0, 8);
const users: string[] = [];
const paymentIds: string[] = [];
const card = (number: string) => ({ number, expiry: "12/34", cvc: "123" });
const OK = card("4242424242424242");
const DECLINED = card("4000000000000002");
const CHALLENGE = card("4000002760003184");

async function pay(amount = 500, provider = "test") {
  const userId = `co-${tag}-${users.length}`;
  users.push(userId);
  process.env.PAYMENT_PROVIDER = provider;
  const id = await createPayment({ userId, purpose: "topup", amount });
  delete process.env.PAYMENT_PROVIDER;
  paymentIds.push(id);

  return { id, userId };
}

const load = async (id: string) => (await getPayment(id))!;

function bank(status: Partial<IInvoiceStatus> = {}, removeFails = false) {
  const removed: string[] = [];
  let created = 0;

  const gateway: IPaymentGateway = {
    createInvoice: async () => ({ ref: `inv-${tag}-${users.length}-${++created}`, pageUrl: "https://bank.test/pay" }),
    getInvoice: async () => ({ state: "waiting", amount: 500, currency: 980, reference: paymentIds.at(-1)!, cardMask: null, failureReason: null, ...status }),
    removeInvoice: async (ref) => {
      if (removeFails) throw new Error("already paid");
      removed.push(ref);
    },
    acceptsPage: () => true,
    readWebhook: async () => null,
  };

  return { gateway, removed };
}

async function withInvoice() {
  const payment = await pay(500, "monobank");
  await attachInvoice(payment.id, { ref: `ref-${payment.id}`, pageUrl: "https://bank.test/pay" });

  return payment;
}

after(async () => {
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, users));
  await db.delete(notifications).where(inArray(notifications.userId, users));
  await db.delete(auditLog).where(inArray(auditLog.targetId, paymentIds));
  await db.delete(payments).where(inArray(payments.userId, users));
  await db.delete(actionLimits).where(inArray(actionLimits.key, users.map((id) => `card-declines:${id}`)));
});

test("test bank: the approved card tops up once even with parallel clicks", async () => {
  const { id, userId } = await pay();
  const payment = await load(id);
  await Promise.all([chargeTestCard(payment, OK), chargeTestCard(payment, OK), chargeTestCard(payment, OK)]);
  assert.equal(await getBalance(userId), 500);
  const saved = await load(id);
  assert.equal(saved.status, "paid");
  assert.equal(saved.cardMask, "•••• 4242");
  assert.ok(!JSON.stringify(saved).includes("4242424242424242"), "the full card number is never stored");
});

test("test bank: after a decline the same payment can be paid with another card", async () => {
  const { id, userId } = await pay();
  assert.equal((await chargeTestCard(await load(id), DECLINED)).ok, false);
  assert.equal((await load(id)).status, "pending");
  assert.equal((await chargeTestCard(await load(id), OK)).ok, true);
  assert.equal(await getBalance(userId), 500);
});

test("test bank: five declines close the payment", async () => {
  const { id, userId } = await pay();
  for (let i = 0; i < 5; i += 1) await chargeTestCard(await load(id), DECLINED);
  assert.equal((await load(id)).status, "failed");
  assert.equal((await chargeTestCard(await load(id), OK)).ok, false);
  assert.equal(await getBalance(userId), 0);
});

test("test bank: the bank code is required, cannot be skipped and cannot be guessed", async () => {
  const { id, userId } = await pay();
  assert.equal((await confirmTestCard(await load(id), "123456")).ok, false);
  const first = await chargeTestCard(await load(id), CHALLENGE);
  assert.deepEqual(first, { ok: true, step: "challenge" });
  assert.equal(await getBalance(userId), 0);
  assert.equal((await confirmTestCard(await load(id), "000000")).ok, false);
  assert.equal((await confirmTestCard(await load(id), "123456")).ok, true);
  assert.equal(await getBalance(userId), 500);

  const guess = await pay();
  await chargeTestCard(await load(guess.id), CHALLENGE);
  for (let i = 0; i < 5; i += 1) await confirmTestCard(await load(guess.id), "000000");
  assert.equal((await load(guess.id)).status, "failed");
});

test("test bank: test cards stop working once a real provider is on", async () => {
  const { id } = await pay();
  process.env.PAYMENT_PROVIDER = "monobank";

  try {
    assert.equal((await chargeTestCard(await load(id), OK)).ok, false);
  } finally {
    delete process.env.PAYMENT_PROVIDER;
  }

  assert.equal((await load(id)).status, "pending");
});

test("bank: two parallel openings leave one invoice, the extra one is removed", async () => {
  const { id } = await pay(500, "monobank");
  const payment = await load(id);
  const { gateway, removed } = bank();
  const urls = await Promise.all([openInvoice(payment, gateway), openInvoice(payment, gateway)]);
  assert.deepEqual(urls, ["https://bank.test/pay", "https://bank.test/pay"]);
  assert.equal(removed.length, 1);
  assert.notEqual((await load(id)).providerRef, removed[0]);
});

test("bank: repeated confirmations settle the payment once", async () => {
  const { id, userId } = await withInvoice();
  const { gateway } = bank({ state: "paid", cardMask: "•••• 1902" });
  const payment = await load(id);
  await Promise.all([syncPayment(payment, gateway), syncPayment(payment, gateway), syncPayment(payment, gateway)]);
  await syncPayment(await load(id), gateway);
  assert.equal(await getBalance(userId), 500);
  assert.equal((await load(id)).cardMask, "•••• 1902");
});

test("bank: a wrong amount, currency or reference is never settled", async () => {
  for (const wrong of [{ amount: 1 }, { currency: 840 }, { reference: "other" }]) {
    const { id, userId } = await withInvoice();
    await syncPayment(await load(id), bank({ state: "paid", ...wrong }).gateway);
    assert.equal((await load(id)).status, "pending");
    assert.equal(await getBalance(userId), 0);
  }
});

test("bank: a decline keeps the payment open, an expired invoice closes it", async () => {
  const { id } = await withInvoice();
  await syncPayment(await load(id), bank({ state: "declined" }).gateway);
  const declined = await load(id);
  assert.equal(declined.status, "pending");
  assert.equal(declined.failureReason, "The bank declined the payment");
  await syncPayment(declined, bank({ state: "expired" }).gateway);
  assert.equal((await load(id)).status, "failed");
});

test("bank: money that arrives after the payment was closed goes to the wallet once", async () => {
  const { id, userId } = await withInvoice();
  await settlePayment(id, "cancelled");
  const { gateway } = bank({ state: "paid" });
  const closed = await load(id);
  await Promise.all([syncPayment(closed, gateway), syncPayment(closed, gateway)]);
  assert.equal(await getBalance(userId), 500);
  assert.equal((await load(id)).status, "paid");
});

test("bank: cancelling a payment that is already paid keeps the money", async () => {
  const { id, userId } = await withInvoice();
  const result = await cancelPayment(await load(id), bank({ state: "paid" }, true).gateway);
  assert.equal(result.status, "paid");
  assert.equal(await getBalance(userId), 500);

  const open = await withInvoice();
  const { gateway, removed } = bank();
  assert.equal((await cancelPayment(await load(open.id), gateway)).status, "cancelled");
  assert.equal(removed.length, 1);
});

test("reconcile: abandoned payments are closed, fresh ones stay", async () => {
  const old = await pay();
  const fresh = await pay();
  await db.update(payments).set({ createdAt: new Date(Date.now() - 2 * 86_400_000) }).where(eq(payments.id, old.id));
  await reconcilePayments();
  assert.equal((await load(old.id)).status, "cancelled");
  assert.equal((await load(fresh.id)).status, "pending");
});

test("retry: only a closed payment can be repeated, as a new one", async () => {
  const { id, userId } = await pay();
  assert.equal(await retryPayment(await load(id)), null);
  await settlePayment(id, "cancelled");
  const next = await retryPayment(await load(id));
  assert.ok(next && next !== id);
  const created = await load(next);
  assert.deepEqual([created.userId, created.amount, created.status], [userId, 500, "pending"]);
});

test("security: a payment changed in the database is never settled", async () => {
  for (const change of [{ amount: 9000 }, { purpose: "support" as const }, { refId: "other" }, { seal: null }]) {
    const { id, userId } = await pay();
    await db.update(payments).set(change).where(eq(payments.id, id));
    assert.equal(await settlePayment(id, "paid"), null);
    assert.equal((await load(id)).status, "pending");
    assert.equal(await getBalance(userId), 0);
    const log = await db.select().from(auditLog).where(eq(auditLog.targetId, id));
    assert.ok(log.some((entry) => entry.action === "payment.tampered"));
  }
});

test("security: moving a payment to another account breaks the seal", async () => {
  const { id } = await pay();
  const thief = await pay();
  await db.update(payments).set({ userId: thief.userId }).where(eq(payments.id, id));
  assert.equal(await settlePayment(id, "paid"), null);
  assert.equal(await getBalance(thief.userId), 0);
});

test("security: ten declines in a day pause card payments for the account, not only for one payment", async () => {
  const first = await pay();
  const next = async () => {
    const id = await createPayment({ userId: first.userId, purpose: "topup", amount: 500 });
    paymentIds.push(id);

    return id;
  };

  for (let i = 0; i < 5; i += 1) await chargeTestCard(await load(first.id), DECLINED);
  const second = await next();
  for (let i = 0; i < 5; i += 1) await chargeTestCard(await load(second), DECLINED);
  const third = await next();
  const result = await chargeTestCard(await load(third), OK);
  assert.match(result.ok ? "" : result.error, /paused/);
  assert.equal(await getBalance(first.userId), 0);
  const alerts = await db.select().from(notifications).where(eq(notifications.userId, first.userId));
  assert.equal(alerts.filter((item) => item.title === "Card payments are paused").length, 1);
});

test("security: a payment page left open for more than 30 minutes is closed", async () => {
  const { id } = await pay();
  assert.equal((await closeIfExpired(await load(id))).status, "pending");
  await db.update(payments).set({ createdAt: new Date(Date.now() - 31 * 60_000) }).where(eq(payments.id, id));
  const closed = await closeIfExpired(await load(id));
  assert.equal(closed.status, "failed");
  assert.equal(closed.failureReason, "The payment time has expired");
});

test("security: the database refuses one bank invoice for two payments and a non-positive amount", async () => {
  const one = await pay(500, "monobank");
  const two = await pay(500, "monobank");
  await attachInvoice(one.id, { ref: `same-${tag}`, pageUrl: "https://bank.test/pay" });
  await assert.rejects(attachInvoice(two.id, { ref: `same-${tag}`, pageUrl: "https://bank.test/pay" }));
  await assert.rejects(createPayment({ userId: one.userId, purpose: "topup", amount: 0 }));
});
