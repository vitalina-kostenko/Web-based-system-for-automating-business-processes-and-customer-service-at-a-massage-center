import { test } from "node:test";
import assert from "node:assert/strict";
import { decideWindow } from "../src/shared/services/rate-limit/rate-limit.service";
import { sanitizeDetails } from "../src/shared/services/audit/audit.service";
import { actionMail, devOutbox, isMailConfigured, sendMail } from "../src/shared/services/mail/mail.service";
import { auditLabels } from "../src/entities/audit/lib/audit.util";

test("ліміт: перший запит відкриває вікно", () => {
  assert.deepEqual(decideWindow(null, 3, 60_000, 1000), { allowed: true, next: { windowStart: 1000, count: 1 } });
});

test("ліміт: у межах вікна рахує до ліміту і блокує понад", () => {
  let state = decideWindow(null, 3, 60_000, 0).next;
  state = decideWindow(state, 3, 60_000, 10).next;
  const third = decideWindow(state, 3, 60_000, 20);
  assert.equal(third.allowed, true);
  const fourth = decideWindow(third.next, 3, 60_000, 30);
  assert.equal(fourth.allowed, false);
  assert.equal(fourth.retryAfterSec, 60);
});

test("ліміт: після закінчення вікна лічильник скидається", () => {
  const blocked = { windowStart: 0, count: 3 };
  assert.equal(decideWindow(blocked, 3, 60_000, 59_999).allowed, false);
  assert.deepEqual(decideWindow(blocked, 3, 60_000, 60_000), { allowed: true, next: { windowStart: 60_000, count: 1 } });
});

test("ліміт: retryAfter округлюється вгору й рахує залишок вікна", () => {
  assert.equal(decideWindow({ windowStart: 0, count: 5 }, 5, 60_000, 59_500).retryAfterSec, 1);
});

test("журнал: паролі, токени, коди, ключі й картки вирізаються", () => {
  const clean = sanitizeDetails({
    password: "x",
    newPassword: "y",
    token: "t",
    totpCode: "123456",
    cardNumber: "4111",
    apiKey: "k",
    secret: "s",
    from: "pending",
    to: "cancelled",
    amount: 800,
  });
  assert.deepEqual(clean, { from: "pending", to: "cancelled", amount: 800 });
});

test("журнал: довгі рядки обрізаються до 200 символів", () => {
  const clean = sanitizeDetails({ note: "a".repeat(500) });
  assert.equal((clean.note as string).length, 201);
});

test("журнал: кожна дія, що пишеться в коді, має підпис", () => {
  for (const action of ["appointment.status", "appointment.no_show", "account.2fa_disable", "account.delete", "payment.settled", "team.invite"]) {
    assert.ok(auditLabels[action], action);
  }
});

test("пошта: без RESEND_API_KEY лист іде в журнал розробника", async () => {
  delete process.env.RESEND_API_KEY;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;
  assert.equal(isMailConfigured(), false);
  const result = await sendMail(actionMail("a@b.c", "Тест", "Привіт", "https://x/reset?token=1", "Відкрити"));
  assert.equal(result.dev, true);
  const last = devOutbox().at(-1)!;
  assert.equal(last.to, "a@b.c");
  assert.match(last.text, /https:\/\/x\/reset\?token=1/);
  assert.match(last.html ?? "", /<a href="https:\/\/x\/reset\?token=1"/);
});

test("пошта: SMTP (Gmail) вважається налаштованою поштою", () => {
  process.env.SMTP_USER = "calma@example.com";
  process.env.SMTP_PASSWORD = "app-password";
  assert.equal(isMailConfigured(), true);
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;
  assert.equal(isMailConfigured(), false);
});

test("пошта: журнал розробника не росте понад 50 листів", async () => {
  for (let i = 0; i < 60; i++) await sendMail({ to: `${i}@x`, subject: "s", text: "t" });
  assert.equal(devOutbox().length, 50);
});
