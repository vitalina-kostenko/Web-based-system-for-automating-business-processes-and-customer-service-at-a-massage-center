import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { eq, like } from "drizzle-orm";
import { actionLimits, appointments, auditLog, db, masters, services, user } from "../src/shared/models";
import { rateLimit } from "../src/shared/services/rate-limit/rate-limit.service";
import { audit } from "../src/shared/services/audit/audit.service";
import { encryptField } from "../src/shared/services/crypto/field-crypto.util";
import { buildPersonalExport } from "../src/features/manage-account/api/export.service";

process.env.DATA_ENCRYPTION_KEY ??= "3c9e71b2a4d85f06e1b7c3a90d2f4e68b1a5c7d9e3f20416a8b6c4d2e0f1a3b5";
const tag = randomUUID().slice(0, 8);

after(async () => {
  await db.delete(actionLimits).where(like(actionLimits.key, `%${tag}%`));
  await db.delete(auditLog).where(like(auditLog.action, `test.${tag}%`));
  await db.delete(appointments).where(eq(appointments.userId, `x-${tag}`));
  await db.delete(masters).where(eq(masters.id, `m-${tag}`));
  await db.delete(services).where(eq(services.id, `s-${tag}`));
  await db.delete(user).where(eq(user.id, `x-${tag}`));
});

test("ліміт у базі: 50 паралельних запитів при ліміті 10 - пропускає рівно 10", async () => {
  const results = await Promise.all(Array.from({ length: 50 }, () => rateLimit(`t:${tag}:a`, 10, 60)));
  assert.equal(results.filter((r) => r.allowed).length, 10);
  assert.ok(results.filter((r) => !r.allowed).every((r) => r.retryAfterSec > 0 && r.retryAfterSec <= 60));
});

test("ліміт у базі: різні ключі не заважають одне одному, вікно скидається", async () => {
  const now = Date.now();
  for (let i = 0; i < 3; i++) await rateLimit(`t:${tag}:b`, 3, 60, now);
  assert.equal((await rateLimit(`t:${tag}:b`, 3, 60, now)).allowed, false);
  assert.equal((await rateLimit(`t:${tag}:c`, 3, 60, now)).allowed, true);
  assert.equal((await rateLimit(`t:${tag}:b`, 3, 60, now + 61_000)).allowed, true);
});

test("журнал у базі: запис без секретів і з автором", async () => {
  await audit({ id: "u1", name: "Олена", role: "staff" }, `test.${tag}`, { type: "appointment", id: "a1" }, { password: "p", to: "confirmed" });
  const [row] = await db.select().from(auditLog).where(eq(auditLog.action, `test.${tag}`));
  assert.equal(row.actorName, "Олена");
  assert.deepEqual(row.details, { to: "confirmed" });
});

test("експорт: телефон і побажання розшифровані, секретів немає", async () => {
  await db.insert(user).values({ id: `x-${tag}`, name: "Експорт", email: `${tag}@x.test`, phone: encryptField("+380501112233", "user.phone") });
  await db.insert(services).values({ id: `s-${tag}`, name: "S", durationMin: 60, price: 100 });
  await db.insert(masters).values({ id: `m-${tag}`, name: "M", specialty: "s" });
  await db.insert(appointments).values({
    id: randomUUID(), userId: `x-${tag}`, clientName: "Експорт", clientEmail: `${tag}@x.test`, serviceId: `s-${tag}`, masterId: `m-${tag}`,
    startsAt: new Date(), endsAt: new Date(), price: 100, notes: encryptField("болить шия", "appointment.notes"),
  });
  const data = await buildPersonalExport(`x-${tag}`);
  assert.equal(data.profile?.phone, "+380501112233");
  assert.equal(data.appointments[0].notes, "болить шия");
  const text = JSON.stringify(data);
  assert.ok(!text.includes("enc:v"));
  assert.ok(!/password|secret|backupCodes|token/i.test(Object.keys(data.profile ?? {}).join(",")));
});

test("auth: зміна пошти й видалення акаунта напряму через /api/auth заборонені (лише з профілю з паролем)", async () => {
  const { auth } = await import("../src/shared/services/auth/auth.config");
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const email = `guard-${tag}@test.local`;
  const signUp = await auth.handler(
    new Request(`${base}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base },
      body: JSON.stringify({ name: "Guard", email, password: "Guard123456", acceptTerms: true, accountType: "client" }),
    }),
  );
  const cookie = (signUp.headers.get("set-cookie") ?? "").split(";")[0];
  try {
    for (const path of ["change-email", "delete-user"]) {
      const response = await auth.handler(
        new Request(`${base}/api/auth/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: base, cookie },
          body: JSON.stringify({ newEmail: `x${email}` }),
        }),
      );
      assert.equal(response.status, 403, path);
    }
    const [row] = await db.select({ email: user.email }).from(user).where(eq(user.email, email));
    assert.ok(row, "акаунт не видалено й пошту не змінено");
  } finally {
    await db.delete(user).where(like(user.email, `%guard-${tag}@test.local`));
  }
});
