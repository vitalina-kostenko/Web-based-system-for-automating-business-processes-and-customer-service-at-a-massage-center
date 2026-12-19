import { test } from "node:test";
import assert from "node:assert/strict";
import { canAccessConversation, masterChatAccess, normalizeMessage, supportAccess } from "../src/entities/chat/lib/access.util";
import { summarizeClientRatings } from "../src/entities/client-rating/lib/client-rating.util";
import { decideSignUpRole } from "../src/shared/lib/auth/sign-up-role.util";

const now = new Date("2026-12-19T12:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 86_400_000);

// ---- підтримка: 3 дні безкоштовно, далі платно або в пакеті
test("підтримка: перші 3 дні після реєстрації безкоштовно", () => {
  const a = supportAccess({ userCreatedAt: days(-1), now });
  assert.equal(a.allowed, true);
  assert.equal(a.source, "trial");
  assert.equal(a.until?.getTime(), days(2).getTime());
});

test("підтримка: після 3 днів без оплати закрито", () => {
  const a = supportAccess({ userCreatedAt: days(-3.01), now });
  assert.equal(a.allowed, false);
  assert.equal(a.source, null);
});

test("підтримка: рівно 3 дні — вже закрито (межа не включно)", () => {
  assert.equal(supportAccess({ userCreatedAt: days(-3), now }).allowed, false);
});

test("підтримка: підписка відкриває доступ", () => {
  const a = supportAccess({ userCreatedAt: days(-10), subscriptionUntil: days(20), now });
  assert.deepEqual([a.allowed, a.source], [true, "subscription"]);
});

test("підтримка: пакет відкриває доступ; береться найпізніша дата", () => {
  const a = supportAccess({ userCreatedAt: days(-1), packageSupportUntil: days(50), subscriptionUntil: days(10), now });
  assert.deepEqual([a.source, a.until?.getTime()], ["package", days(50).getTime()]);
});

test("підтримка: прострочені пакет і підписка не допомагають", () => {
  assert.equal(supportAccess({ userCreatedAt: days(-30), packageSupportUntil: days(-1), subscriptionUntil: days(-2), now }).allowed, false);
});

// ---- чат з майстром: платний
test("майстер: після завершеної консультації — відкрито", () => {
  assert.deepEqual(masterChatAccess({ completedConsultation: true, activePackage: false, visitedMaster: true }), { allowed: true, reason: "consultation" });
});

test("майстер: пакет відкриває чат лише з майстром, до якого вже ходили", () => {
  assert.equal(masterChatAccess({ completedConsultation: false, activePackage: true, visitedMaster: true }).allowed, true);
  assert.equal(masterChatAccess({ completedConsultation: false, activePackage: true, visitedMaster: false }).allowed, false);
});

test("майстер: звичайний візит без консультації чи пакета — закрито", () => {
  assert.deepEqual(masterChatAccess({ completedConsultation: false, activePackage: false, visitedMaster: true }), { allowed: false, reason: "needs_paid" });
});

// ---- хто бачить розмову
const masterConv = { clientId: "c1", kind: "master" as const, masterId: "m1" };
const supportConv = { clientId: "c1", kind: "support" as const, masterId: null };

test("доступ: клієнт бачить лише свої розмови", () => {
  assert.equal(canAccessConversation(masterConv, { id: "c1", role: "client" }), true);
  assert.equal(canAccessConversation(masterConv, { id: "c2", role: "client" }), false);
});

test("доступ: майстер — лише свої розмови з клієнтами, не підтримку", () => {
  assert.equal(canAccessConversation(masterConv, { id: "s", role: "staff", masterId: "m1" }), true);
  assert.equal(canAccessConversation(masterConv, { id: "s", role: "staff", masterId: "m2" }), false);
  assert.equal(canAccessConversation(supportConv, { id: "s", role: "staff", masterId: "m1" }), false);
  assert.equal(canAccessConversation(masterConv, { id: "s", role: "staff", masterId: null }), false);
});

test("доступ: підтримка — лише звернення в підтримку; власник — усе", () => {
  assert.equal(canAccessConversation(supportConv, { id: "p", role: "support" }), true);
  assert.equal(canAccessConversation(masterConv, { id: "p", role: "support" }), false);
  assert.equal(canAccessConversation(masterConv, { id: "a", role: "admin" }), true);
});

test("повідомлення: обрізаються пробіли, зайві порожні рядки, ліміт 2000", () => {
  assert.equal(normalizeMessage("  привіт\r\n\r\n\r\n\r\nяк справи  "), "привіт\n\nяк справи");
  assert.equal(normalizeMessage("   "), null);
  assert.equal(normalizeMessage("а".repeat(2001)), null);
  assert.equal(normalizeMessage("а".repeat(2000))?.length, 2000);
});

// ---- оцінки клієнтів
test("оцінка клієнта: середні по критеріях, позначки рахуються", () => {
  const s = summarizeClientRatings([
    { punctuality: 5, politeness: 5, followsAdvice: 4, tags: ["polite"] },
    { punctuality: 3, politeness: 5, followsAdvice: 4, tags: ["late", "polite"] },
  ])!;
  assert.deepEqual([s.count, s.punctuality, s.politeness, s.followsAdvice, s.average], [2, 4, 5, 4, 4.3]);
  assert.deepEqual(s.tags, { polite: 2, late: 1 });
  assert.equal(s.attention, false);
});

test("оцінка клієнта: «потребує уваги» при середній < 3 або ≥ 2 негативних позначках", () => {
  assert.equal(summarizeClientRatings([{ punctuality: 2, politeness: 3, followsAdvice: 2, tags: [] }])!.attention, true);
  assert.equal(
    summarizeClientRatings([
      { punctuality: 5, politeness: 5, followsAdvice: 5, tags: ["conflict"] },
      { punctuality: 5, politeness: 5, followsAdvice: 5, tags: ["ignores_rules"] },
    ])!.attention,
    true,
  );
});

test("оцінка клієнта: невідомі позначки ігноруються, без оцінок — null", () => {
  assert.deepEqual(summarizeClientRatings([{ punctuality: 4, politeness: 4, followsAdvice: 4, tags: ["хамло", "late"] }])!.tags, { late: 1 });
  assert.equal(summarizeClientRatings([]), null);
});

// ---- роль підтримки через запрошення
test("реєстрація: запрошення в підтримку дає роль support", () => {
  const invite = { email: "s@x.ua", expiresAt: days(5), acceptedAt: null, role: "support" as const };
  assert.deepEqual(decideSignUpRole({ accountType: "personal", hasOwner: true, invite, email: "s@x.ua", now }), { ok: true, role: "support" });
});
