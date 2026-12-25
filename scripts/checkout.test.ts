import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createSign, generateKeyPairSync } from "node:crypto";
import { checkTestCard, formatCardNumber, formatExpiry, isExpiryValid, maskCard, passesLuhn } from "@/entities/payment/lib/card.util";
import { normalizeProvider } from "@/entities/payment/lib/provider.util";
import { createMonobankGateway, isBankPage, verifyMonobankSignature } from "@/entities/payment/api/monobank.gateway";
import { UK_DICTIONARY } from "@/shared/i18n/dictionaries/uk.dictionary";
import { RU_DICTIONARY } from "@/shared/i18n/dictionaries/ru.dictionary";
import { TEST_CARDS } from "@/entities/payment/model/test-cards.constants";

const now = new Date("2026-12-25T12:00:00Z");
const good = { number: "4242 4242 4242 4242", expiry: "12/34", cvc: "123" };

function keys() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString();

  return { privateKey, encoded: Buffer.from(pem).toString("base64") };
}

const sign = (body: string, key: ReturnType<typeof keys>) => createSign("SHA256").update(body).sign(key.privateKey, "base64");

function fakeApi(answers: Record<string, unknown>) {
  const calls: { path: string; body: Record<string, unknown> | null; token: string }[] = [];

  const request = (async (url: string, init: RequestInit) => {
    const path = url.replace("https://api.monobank.ua/api/merchant", "").split("?")[0];
    calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : null, token: (init.headers as Record<string, string>)["X-Token"] });
    if (!(path in answers)) return new Response("{}", { status: 404 });

    return new Response(JSON.stringify(answers[path]));
  }) as unknown as typeof fetch;

  return { calls, request };
}

test("card: every test card passes the Luhn check, a typo does not", () => {
  for (const card of TEST_CARDS) assert.ok(passesLuhn(card.number), card.number);
  assert.equal(passesLuhn("4242424242424241"), false);
});

test("card: a valid number outside the test list is refused, so a real card is never accepted", () => {
  const result = checkTestCard({ ...good, number: "5555 5555 5555 4444" }, now);
  assert.equal(result.ok, false);
  assert.match(result.ok ? "" : result.error, /Do not enter a real card/);
});

test("card: expiry, CVC and formatting", () => {
  assert.equal(isExpiryValid("12/26", now), true);
  assert.equal(isExpiryValid("11/26", now), false);
  assert.equal(isExpiryValid("13/30", now), false);
  assert.equal(checkTestCard({ ...good, cvc: "12" }, now).ok, false);
  assert.equal(checkTestCard(good, now).ok, true);
  assert.equal(formatCardNumber("42424242424242429999"), "4242 4242 4242 4242");
  assert.equal(formatExpiry("1234"), "12/34");
  assert.equal(maskCard("4242424242424242"), "•••• 4242");
});

test("provider: mock is an alias of test, an unknown name is not silently replaced", () => {
  assert.equal(normalizeProvider(undefined), "test");
  assert.equal(normalizeProvider("mock"), "test");
  assert.equal(normalizeProvider("monobank"), "monobank");
  assert.equal(normalizeProvider("monobnk"), null);
});

test("monobank: the invoice is created in kopecks with the payment id as reference", async () => {
  const api = fakeApi({ "/invoice/create": { invoiceId: "inv1", pageUrl: "https://pay.mbnk.biz/inv1" } });
  const gateway = createMonobankGateway({ token: "t0", request: api.request });
  const invoice = await gateway.createInvoice({ reference: "p1", amount: 950, description: "d", returnUrl: "https://a/r", webhookUrl: "https://a/w" });
  assert.deepEqual(invoice, { ref: "inv1", pageUrl: "https://pay.mbnk.biz/inv1" });
  assert.equal(api.calls[0].token, "t0");
  assert.equal(api.calls[0].body?.amount, 95_000);
  assert.equal(api.calls[0].body?.ccy, 980);
  assert.deepEqual(api.calls[0].body?.merchantPaymInfo, { reference: "p1", destination: "d" });
});

test("monobank: statuses are mapped and only the last card digits are kept", async () => {
  const body = { invoiceId: "i", amount: 5000, ccy: 980, reference: "p1", paymentInfo: { maskedPan: "444403******1902" } };
  const read = (status: string) => createMonobankGateway({ token: "t", request: fakeApi({ "/invoice/status": { ...body, status } }).request }).getInvoice("i");
  assert.deepEqual(await read("success"), { state: "paid", amount: 50, currency: 980, reference: "p1", cardMask: "•••• 1902", failureReason: null });
  assert.equal((await read("processing")).state, "waiting");
  assert.equal((await read("failure")).state, "declined");
  assert.equal((await read("expired")).state, "expired");
  await assert.rejects(read("something-new"));
});

test("monobank: webhook with a valid signature is read, a forged or changed one is not", async () => {
  const key = keys();
  const body = JSON.stringify({ invoiceId: "inv1", status: "success" });
  const gateway = createMonobankGateway({ token: "t", request: fakeApi({ "/pubkey": { key: key.encoded } }).request });
  assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, key) })), "inv1");
  assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, keys()) })), null);
  assert.equal(await gateway.readWebhook(body.replace("inv1", "inv2"), new Headers({ "x-sign": sign(body, key) })), null);
  assert.equal(await gateway.readWebhook(body, new Headers()), null);
  assert.equal(verifyMonobankSignature(body, "garbage", "garbage"), false);
});

test("translations: every text of the payment pages exists in uk and ru", () => {
  const files = readdirSync("src/modules/pay", { recursive: true }).map((name) => `src/modules/pay/${String(name)}`).filter((name) => name.endsWith(".tsx"));
  const source = files.map((file) => readFileSync(file, "utf8")).join("\n");
  const texts = [...source.matchAll(/\bt\("([^"]+)"/g), ...source.matchAll(/label[=:] ?"([^"]+)"/g)].map((match) => match[1]);
  const missing = [...new Set([...texts, ...TEST_CARDS.map((card) => card.label)])].filter((text) => text !== "CVC" && (!(text in UK_DICTIONARY) || !(text in RU_DICTIONARY)));
  assert.ok(files.length > 4);
  assert.deepEqual(missing, []);
});

test("monobank: the client is sent only to a bank address", () => {
  assert.equal(isBankPage("https://pay.mbnk.biz/x"), true);
  assert.equal(isBankPage("https://pay.monobank.ua/x"), true);

  for (const url of ["http://pay.mbnk.biz/x", "https://mbnk.biz.evil.com/x", "https://evilmbnk.biz/x", "https://user@pay.mbnk.biz/x", "javascript:alert(1)", undefined]) {
    assert.equal(isBankPage(url), false, String(url));
  }
});

test("monobank: a changed bank key is loaded again, a forged signature is refused with any key", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() });

  try {
    const oldKey = keys();
    const newKey = keys();
    const answers = { "/pubkey": { key: oldKey.encoded } };
    const api = fakeApi(answers);
    const gateway = createMonobankGateway({ token: "t", request: api.request });
    const body = JSON.stringify({ invoiceId: "inv1" });
    assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, oldKey) })), "inv1");
    answers["/pubkey"] = { key: newKey.encoded };
    assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, newKey) })), null, "the key is not loaded more often than once a minute");
    mock.timers.tick(61_000);
    assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, newKey) })), "inv1");
    mock.timers.tick(61_000);
    assert.equal(await gateway.readWebhook(body, new Headers({ "x-sign": sign(body, keys()) })), null);
    assert.equal(api.calls.length, 3);
  } finally {
    mock.timers.reset();
  }
});
