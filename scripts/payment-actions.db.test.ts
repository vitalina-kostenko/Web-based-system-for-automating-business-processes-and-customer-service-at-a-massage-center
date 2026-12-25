import { after, before, beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { createSign, generateKeyPairSync, randomUUID } from "node:crypto";
import { eq, inArray, like } from "drizzle-orm";
import { actionLimits, auditLog, clientPackageCredits, clientPackages, db, notifications, packageItems, packages, payments, services, subscriptions, user, walletTransactions } from "@/shared/models";
import { createPayment, getPayment } from "@/entities/payment";
import { addEntry, getBalance } from "@/entities/wallet";
import { SUPPORT_PRICE, TOPUP_MAX, TOPUP_MIN } from "@/shared/constants/wellness.constants";

const tag = randomUUID().slice(0, 8);
const ids = { owner: `pa-${tag}-owner`, thief: `pa-${tag}-thief`, service: `pa-s-${tag}`, pack: `pa-p-${tag}`, closed: `pa-c-${tag}` };
const people = [ids.owner, ids.thief];
const card = { number: "4242 4242 4242 4242", expiry: "12/34", cvc: "123" };
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const bankKey = Buffer.from(publicKey.export({ type: "spki", format: "pem" }).toString()).toString("base64");
let session: string | null = ids.owner;
let bank: Record<string, unknown> = {};
let bankCalls: { path: string; body: Record<string, unknown> | null }[] = [];

class SignInRedirect extends Error {}

mock.module("next/cache", { namedExports: { revalidatePath: () => undefined } });

mock.module("@/shared/services/auth/session.service", {
  namedExports: {
    requireUser: async () => {
      if (!session) throw new SignInRedirect();

      return { id: session, name: "Test", email: `${session}@test.local`, role: "client" };
    },
    getSessionUser: async () => null,
  },
});

const realFetch = globalThis.fetch;

mock.method(globalThis, "fetch", (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (!url.startsWith("https://api.monobank.ua/")) return realFetch(input, init);
  const path = url.replace("https://api.monobank.ua/api/merchant", "").split("?")[0];
  bankCalls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null });
  if (path === "/pubkey") return new Response(JSON.stringify({ key: bankKey }));

  return path in bank ? new Response(JSON.stringify(bank[path])) : new Response("{}", { status: 500 });
}) as typeof fetch);

const load = async (id: string) => (await getPayment(id))!;
const errorOf = (result: { ok: boolean; error?: string }) => (result.ok ? "" : (result as { error: string }).error);
const checkout = () => import("@/features/checkout/api/checkout.actions");
const purchase = () => import("@/features/purchase/api/purchase.actions");
const resetLimits = () => db.delete(actionLimits).where(like(actionLimits.key, `%${tag}%`));

function useBank() {
  Object.assign(process.env, { PAYMENT_PROVIDER: "monobank", MONOBANK_TOKEN: "test-token", NEXT_PUBLIC_APP_URL: "https://calma.test" });
}

async function sendWebhook(body: string, options: { signed?: boolean; provider?: string; headers?: Record<string, string> } = {}) {
  const { POST } = await import("../app/api/payments/[provider]/webhook/route");
  const sign = createSign("SHA256").update(body).sign(privateKey, "base64");
  const headers = { ...(options.signed === false ? {} : { "x-sign": sign }), ...options.headers };

  return POST(new Request("https://calma.test/webhook", { method: "POST", body, headers }), { params: Promise.resolve({ provider: options.provider ?? "monobank" }) });
}

before(async () => {
  await db.insert(user).values(people.map((id) => ({ id, name: id, email: `${id}@test.local`, createdAt: new Date(Date.now() - 90 * 86_400_000) })));
  await db.insert(services).values({ id: ids.service, name: `S ${tag}`, durationMin: 60, price: 1000 });
  await db.insert(packages).values([
    { id: ids.pack, name: `P ${tag}`, price: 1500, validDays: 30, supportDays: 10 },
    { id: ids.closed, name: `C ${tag}`, price: 10, validDays: 30, supportDays: 10, active: false },
  ]);
  await db.insert(packageItems).values({ packageId: ids.pack, serviceId: ids.service, quantity: 2 });
});

beforeEach(async () => {
  session = ids.owner;
  bank = {};
  bankCalls = [];
  for (const name of ["PAYMENT_PROVIDER", "MONOBANK_TOKEN", "NEXT_PUBLIC_APP_URL"]) delete process.env[name];
  await resetLimits();
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, people));
});

after(async () => {
  const owned = (await db.select({ id: clientPackages.id }).from(clientPackages).where(inArray(clientPackages.userId, people))).map((row) => row.id);
  if (owned.length) await db.delete(clientPackageCredits).where(inArray(clientPackageCredits.clientPackageId, owned));
  await db.delete(clientPackages).where(inArray(clientPackages.userId, people));
  for (const table of [walletTransactions, notifications, subscriptions, payments]) await db.delete(table).where(inArray(table.userId, people));
  await db.delete(auditLog).where(inArray(auditLog.actorId, people));
  await db.delete(packages).where(inArray(packages.id, [ids.pack, ids.closed]));
  await db.delete(services).where(eq(services.id, ids.service));
  await db.delete(user).where(inArray(user.id, people));
  await resetLimits();
});

test("checkout actions: another client's payment looks like a missing one", async () => {
  const { payWithTestCardAction, confirmTestCardAction, openInvoiceAction, cancelPaymentAction, retryPaymentAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 500 });
  session = ids.thief;

  const results = [
    await payWithTestCardAction({ paymentId, ...card }),
    await confirmTestCardAction({ paymentId, code: "123456" }),
    await openInvoiceAction({ paymentId }),
    await cancelPaymentAction({ paymentId }),
    await retryPaymentAction({ paymentId }),
  ];

  for (const result of results) assert.equal(errorOf(result), "Payment not found");
  const saved = await load(paymentId);
  assert.deepEqual([saved.status, saved.attempts], ["pending", 0]);
});

test("checkout actions: nothing works without a session", async () => {
  const { payWithTestCardAction, openInvoiceAction, cancelPaymentAction, retryPaymentAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 500 });
  session = null;
  await assert.rejects(payWithTestCardAction({ paymentId, ...card }), SignInRedirect);
  for (const action of [openInvoiceAction, cancelPaymentAction, retryPaymentAction]) await assert.rejects(action({ paymentId }), SignInRedirect);
  assert.equal((await load(paymentId)).status, "pending");
});

test("checkout actions: broken input is refused before the payment is touched", async () => {
  const { payWithTestCardAction, confirmTestCardAction, openInvoiceAction, cancelPaymentAction, retryPaymentAction } = await checkout();
  const broken = [null, {}, { paymentId: { ne: null } }, { paymentId: "" }, { paymentId: "x".repeat(65) }, { paymentId: ["a"] }];

  for (const input of broken) {
    for (const action of [payWithTestCardAction, confirmTestCardAction, openInvoiceAction, cancelPaymentAction, retryPaymentAction]) {
      assert.equal(errorOf(await action(input as never)), "Invalid request", JSON.stringify(input));
    }
  }

  assert.equal(errorOf(await payWithTestCardAction({ paymentId: "a", number: "4".repeat(25), expiry: "12/34", cvc: "123" })), "Invalid request");
});

test("checkout actions: a fake amount and result in the request are ignored", async () => {
  const { payWithTestCardAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 500 });
  const forged = { paymentId, ...card, number: "4000000000000002", outcome: "paid", status: "paid", amount: 1, userId: ids.thief };
  assert.equal(errorOf(await payWithTestCardAction(forged as never)), "The bank declined the payment");
  const saved = await load(paymentId);
  assert.deepEqual([saved.status, saved.amount, saved.userId], ["pending", 500, ids.owner]);
});

test("checkout actions: more than 20 calls in a minute are refused", async () => {
  const { openInvoiceAction } = await checkout();
  const results = [];
  for (let i = 0; i < 25; i += 1) results.push(errorOf(await openInvoiceAction({ paymentId: "none" })));
  assert.equal(results.filter((error) => error.startsWith("Too many attempts")).length, 5);
});

test("checkout actions: the whole way with a test card, a code, cancel and retry", async () => {
  const { payWithTestCardAction, confirmTestCardAction, cancelPaymentAction, retryPaymentAction } = await checkout();
  const first = await createPayment({ userId: ids.owner, purpose: "topup", amount: 500 });
  assert.deepEqual(await cancelPaymentAction({ paymentId: first }), { ok: true });
  assert.equal((await load(first)).status, "cancelled");
  const retry = await retryPaymentAction({ paymentId: first });
  assert.ok(retry.ok);
  const paymentId = retry.url.split("/").pop()!;
  assert.deepEqual(await payWithTestCardAction({ paymentId, ...card, number: "4000002760003184" }), { ok: true, step: "challenge" });
  assert.deepEqual(await confirmTestCardAction({ paymentId, code: " 123456 " }), { ok: true, step: "done" });
  assert.equal(await getBalance(ids.owner), 500);
  assert.equal(errorOf(await retryPaymentAction({ paymentId })), "This payment can no longer be repeated");
});

test("purchase actions: the price comes from the server, limits are kept, inactive packages are refused", async () => {
  const { topUpAction, buyPackageAction, buySupportAction } = await purchase();

  for (const amount of [TOPUP_MIN - 1, TOPUP_MAX + 1, -500, 100.5, Number.NaN, "500"]) {
    assert.equal((await topUpAction({ amount } as never)).ok, false, String(amount));
  }

  assert.equal(errorOf(await buyPackageAction({ packageId: ids.closed, method: "card" })), "The package is unavailable");
  await resetLimits();
  const bought = await buyPackageAction({ packageId: ids.pack, method: "card", amount: 1, price: 1 } as never);
  const support = await buySupportAction({ method: "card" });
  assert.ok(bought.ok && bought.redirect && support.ok && support.redirect);
  assert.equal((await load(bought.redirect.split("/").pop()!)).amount, 1500);
  assert.equal((await load(support.redirect.split("/").pop()!)).amount, SUPPORT_PRICE);
});

test("purchase actions: a wallet without money buys nothing, with money pays once per purchase", async () => {
  const { buyPackageAction, buySupportAction } = await purchase();
  assert.equal((await buyPackageAction({ packageId: ids.pack, method: "wallet" })).ok, false);
  assert.equal((await buySupportAction({ method: "wallet" })).ok, false);
  await db.transaction((tx) => addEntry(tx, { userId: ids.owner, amount: 2000, kind: "topup", description: "test" }));
  const results = await Promise.all(Array.from({ length: 4 }, () => buyPackageAction({ packageId: ids.pack, method: "wallet" })));
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(await getBalance(ids.owner), 500);
});

test("bank: invoice, signed webhook and receipt, repeated webhooks change nothing", async () => {
  useBank();
  const { openInvoiceAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  const invoiceId = `inv-${tag}`;
  bank = {
    "/invoice/create": { invoiceId, pageUrl: "https://pay.mbnk.biz/i" },
    "/invoice/status": { invoiceId, status: "success", amount: 70_000, ccy: 980, reference: paymentId, paymentInfo: { maskedPan: "444403******1902" } },
  };
  assert.deepEqual(await openInvoiceAction({ paymentId }), { ok: true, url: "https://pay.mbnk.biz/i" });
  const created = bankCalls.find((call) => call.path === "/invoice/create")?.body;
  assert.equal(created?.webHookUrl, "https://calma.test/api/payments/monobank/webhook");
  assert.equal(created?.redirectUrl, `https://calma.test/dashboard/pay/${paymentId}`);
  const body = JSON.stringify({ invoiceId, status: "success" });
  const answers = await Promise.all([sendWebhook(body), sendWebhook(body), sendWebhook(body)]);
  assert.deepEqual(answers.map((answer) => answer.status), [200, 200, 200]);
  assert.equal(await getBalance(ids.owner), 700);
  assert.equal((await load(paymentId)).cardMask, "•••• 1902");
});

test("webhook: a body that says success is not trusted, the bank is asked", async () => {
  useBank();
  const { openInvoiceAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  const invoiceId = `inv2-${tag}`;
  bank = {
    "/invoice/create": { invoiceId, pageUrl: "https://pay.mbnk.biz/i" },
    "/invoice/status": { invoiceId, status: "processing", amount: 70_000, ccy: 980, reference: paymentId },
  };
  await openInvoiceAction({ paymentId });
  assert.equal((await sendWebhook(JSON.stringify({ invoiceId, status: "success", amount: 70_000 }))).status, 200);
  assert.equal((await load(paymentId)).status, "pending");
  assert.equal(await getBalance(ids.owner), 0);
});

test("webhook: unsigned, forged, oversized, unknown and switched off", async () => {
  const body = JSON.stringify({ invoiceId: "unknown", status: "success" });
  assert.equal((await sendWebhook(body)).status, 404, "the bank is off");
  useBank();
  assert.equal((await sendWebhook(body, { signed: false })).status, 401);
  assert.equal((await sendWebhook(body, { signed: false, headers: { "x-sign": "Zm9yZ2Vk" } })).status, 401);
  assert.equal((await sendWebhook("a".repeat(70_000))).status, 413);
  assert.equal((await sendWebhook(body, { headers: { "content-length": "9999999" } })).status, 413);
  assert.equal((await sendWebhook(body, { provider: "liqpay" })).status, 404);
  assert.equal((await sendWebhook(body, { provider: "test" })).status, 404);
  assert.equal((await sendWebhook(body)).status, 200, "an unknown invoice is accepted and ignored");
});

test("bank is down: the client sees a clear message, the payment stays open, the webhook asks to repeat", async () => {
  useBank();
  const { openInvoiceAction, cancelPaymentAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  const down = "Card payment is temporarily unavailable. Try again later.";
  assert.equal(errorOf(await openInvoiceAction({ paymentId })), down);
  const invoiceId = `inv3-${tag}`;
  bank = { "/invoice/create": { invoiceId, pageUrl: "https://pay.mbnk.biz/i" } };
  assert.equal((await openInvoiceAction({ paymentId })).ok, true);
  assert.equal(errorOf(await cancelPaymentAction({ paymentId })), down);
  assert.equal((await sendWebhook(JSON.stringify({ invoiceId }))).status, 500);
  assert.equal((await load(paymentId)).status, "pending");
});

test("bank: a page outside the bank and a missing token stop the payment", async () => {
  useBank();
  const { openInvoiceAction, payWithTestCardAction } = await checkout();
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  bank = { "/invoice/create": { invoiceId: "x", pageUrl: "https://mbnk.biz.evil.example/i" } };
  assert.equal((await openInvoiceAction({ paymentId })).ok, false);
  delete process.env.MONOBANK_TOKEN;
  assert.equal((await openInvoiceAction({ paymentId })).ok, false);
  assert.equal((await payWithTestCardAction({ paymentId, ...card })).ok, false, "test cards do not replace the bank");
  process.env.PAYMENT_PROVIDER = "monobnk";
  await assert.rejects(createPayment({ userId: ids.owner, purpose: "topup", amount: 700 }));
});

test("retry: only while the price and the package are still valid, never for a shop order", async () => {
  const { retryPaymentAction, cancelPaymentAction } = await checkout();

  const closed = async (purpose: "support" | "package" | "order" | "appointment", amount: number, refId?: string) => {
    const paymentId = await createPayment({ userId: ids.owner, purpose, amount, refId });
    await cancelPaymentAction({ paymentId });

    return retryPaymentAction({ paymentId });
  };

  assert.equal((await closed("support", SUPPORT_PRICE)).ok, true);
  assert.equal((await closed("support", 1)).ok, false, "an old price");
  assert.equal((await closed("package", 1500, ids.pack)).ok, true);
  assert.equal((await closed("package", 1, ids.pack)).ok, false, "an old price");
  assert.equal((await closed("package", 10, ids.closed)).ok, false, "an inactive package");
  await resetLimits();
  assert.equal((await closed("order", 100, "none")).ok, false);
  assert.equal((await closed("appointment", 100, "none")).ok, false, "a missing booking");
});

test("purchase actions: support from the wallet, own package is cancelled once, another client's is not", async () => {
  const { buyPackageAction, buySupportAction, cancelPackageAction } = await purchase();
  await db.transaction((tx) => addEntry(tx, { userId: ids.owner, amount: 1500 + SUPPORT_PRICE, kind: "topup", description: "test" }));
  assert.equal((await buySupportAction({ method: "wallet" })).ok, true);
  assert.equal(await getBalance(ids.owner), 1500);
  const known = new Set((await db.select({ id: clientPackages.id }).from(clientPackages).where(eq(clientPackages.userId, ids.owner))).map((row) => row.id));
  assert.equal((await buyPackageAction({ packageId: ids.pack, method: "wallet" })).ok, true);
  const bought = (await db.select().from(clientPackages).where(eq(clientPackages.userId, ids.owner))).find((row) => !known.has(row.id))!;
  session = ids.thief;
  assert.equal((await cancelPackageAction({ clientPackageId: bought.id })).ok, false);
  assert.equal(await getBalance(ids.thief), 0);
  session = ids.owner;
  const results = await Promise.all([1, 2, 3].map(() => cancelPackageAction({ clientPackageId: bought.id })));
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(await getBalance(ids.owner), 1500);
  assert.equal((await cancelPackageAction({ clientPackageId: "" })).ok, false);
});

test("daily check: one broken bank payment does not stop the others, the cron needs a secret", async () => {
  useBank();
  const { attachInvoice } = await import("@/entities/payment");
  const { reconcilePayments } = await import("@/features/checkout/api/sync.service");
  const broken = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  const expired = await createPayment({ userId: ids.owner, purpose: "topup", amount: 800 });
  await attachInvoice(broken, { ref: `odd-${tag}`, pageUrl: "https://pay.mbnk.biz/1" });
  bank = { "/invoice/status": { invoiceId: "x", status: "unknown-state", amount: 1, ccy: 980 } };
  const first = await reconcilePayments();
  assert.ok(first.errors >= 1);
  await attachInvoice(expired, { ref: `exp-${tag}`, pageUrl: "https://pay.mbnk.biz/2" });
  bank = { "/invoice/status": { invoiceId: "x", status: "expired", amount: 80_000, ccy: 980 } };
  assert.equal((await reconcilePayments()).errors, 0);
  assert.deepEqual([(await load(broken)).status, (await load(expired)).status], ["failed", "failed"]);

  const { GET } = await import("../app/api/cron/daily/route");
  const call = GET as unknown as (request: Request, context: unknown) => Promise<Response>;
  const saved = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "right-secret-right-secret";

  try {
    assert.equal((await call(new Request("https://calma.test/api/cron/daily"), {})).status, 401);
    assert.equal((await call(new Request("https://calma.test/api/cron/daily", { headers: { authorization: "Bearer wrong" } }), {})).status, 401);
  } finally {
    if (saved === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = saved;
  }
});

test("bank: the pause after many declines also closes the way to the bank page", async () => {
  useBank();
  const { openInvoiceAction } = await checkout();
  const { rateLimit } = await import("@/shared/services/rate-limit/rate-limit.service");
  const paymentId = await createPayment({ userId: ids.owner, purpose: "topup", amount: 700 });
  bank = { "/invoice/create": { invoiceId: `inv4-${tag}`, pageUrl: "https://pay.mbnk.biz/i" } };
  for (let i = 0; i < 10; i += 1) await rateLimit(`card-declines:${ids.owner}`, 10, 86_400);
  assert.match(errorOf(await openInvoiceAction({ paymentId })), /paused/);
  assert.equal(bankCalls.length, 0);
});
