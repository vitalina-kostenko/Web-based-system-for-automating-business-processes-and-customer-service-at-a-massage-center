import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { and, eq, inArray, like } from "drizzle-orm";
import {
  auditLog,
  clientPackageCredits,
  clientPackages,
  db,
  notifications,
  packageItems,
  packages,
  payments,
  services,
  telegramLinks,
  user as userTable,
  walletTransactions,
} from "../src/shared/models";
import { cancelPackageWithRefund } from "../src/features/purchase/api/cancel-package.service";
import { settlePayment } from "../src/features/checkout/api/settle.service";
import { grantPackage, listClientPackages } from "../src/entities/package";
import { createPayment } from "../src/entities/payment";
import { getBalance } from "../src/entities/wallet";
import { notify } from "../src/entities/notification";
import { deliverToUser } from "../src/shared/services/notify/deliver.service";
import { devOutbox } from "../src/shared/services/mail/mail.service";
import { outbox } from "../src/shared/services/telegram/telegram.service";

const tag = randomUUID().slice(0, 8);
const ids = { service: `s-${tag}`, pkg: `p-${tag}` };
const userIds: string[] = [];
const newUser = async (opts: { telegram?: boolean } = {}) => {
  const id = `c-${tag}-${userIds.length}`;
  userIds.push(id);
  await db.insert(userTable).values({ id, name: "Cancel Test", email: `${id}@test.local` });
  if (opts.telegram) await db.insert(telegramLinks).values({ userId: id, chatId: `chat-${id}` });
  return id;
};
const grant = (userId: string) => db.transaction((tx) => grantPackage(tx, userId, ids.pkg));
const useSessions = (clientPackageId: string, used: number) =>
  db.update(clientPackageCredits).set({ used }).where(eq(clientPackageCredits.clientPackageId, clientPackageId));
const refundsOf = (userId: string) => db.select().from(walletTransactions).where(and(eq(walletTransactions.userId, userId), eq(walletTransactions.kind, "refund")));

before(async () => {
  await db.insert(services).values({ id: ids.service, name: `Масаж ${tag}`, durationMin: 60, price: 1000 });
  await db.insert(packages).values({ id: ids.pkg, name: `Курс ${tag}`, price: 6400, validDays: 60, supportDays: 30 });
  await db.insert(packageItems).values({ packageId: ids.pkg, serviceId: ids.service, quantity: 8 });
});

after(async () => {
  await db.delete(walletTransactions).where(inArray(walletTransactions.userId, userIds));
  await db.delete(notifications).where(inArray(notifications.userId, userIds));
  await db.delete(payments).where(inArray(payments.userId, userIds));
  await db.delete(auditLog).where(inArray(auditLog.actorId, userIds));
  const owned = await db.select({ id: clientPackages.id }).from(clientPackages).where(inArray(clientPackages.userId, userIds));
  if (owned.length) {
    await db.delete(clientPackageCredits).where(inArray(clientPackageCredits.clientPackageId, owned.map((o) => o.id)));
    await db.delete(clientPackages).where(inArray(clientPackages.id, owned.map((o) => o.id)));
  }
  await db.delete(telegramLinks).where(inArray(telegramLinks.userId, userIds));
  await db.delete(userTable).where(inArray(userTable.id, userIds));
  await db.delete(packages).where(eq(packages.id, ids.pkg));
  await db.delete(services).where(like(services.id, `%-${tag}`));
});

test("скасування: 1 сеанс із 8 використано - на гаманець сім восьмих, пакет зникає зі списку", async () => {
  const user = await newUser();
  const id = await grant(user);
  await useSessions(id, 1);
  const outcome = await cancelPackageWithRefund(user, id);
  assert.deepEqual(outcome && { refund: outcome.refund, used: outcome.usedSessions, total: outcome.totalSessions }, { refund: 5600, used: 1, total: 8 });
  assert.equal(await getBalance(user), 5600);
  assert.equal((await listClientPackages(user)).length, 0);
});

test("скасування: нічого не використано - повертається вся вартість пакета", async () => {
  const user = await newUser();
  const id = await grant(user);
  const outcome = await cancelPackageWithRefund(user, id);
  assert.equal(outcome?.refund, 6400);
  assert.equal(await getBalance(user), 6400);
});

test("скасування: усе використано - повернення нуль, запису в гаманці немає", async () => {
  const user = await newUser();
  const id = await grant(user);
  await useSessions(id, 8);
  const outcome = await cancelPackageWithRefund(user, id);
  assert.equal(outcome?.refund, 0);
  assert.equal(await getBalance(user), 0);
  assert.equal((await refundsOf(user)).length, 0);
});

test("скасування: повторне скасування того самого пакета не повертає гроші вдруге", async () => {
  const user = await newUser();
  const id = await grant(user);
  assert.ok(await cancelPackageWithRefund(user, id));
  assert.equal(await cancelPackageWithRefund(user, id), null);
  assert.equal(await getBalance(user), 6400);
});

test("скасування: 5 паралельних скасувань дають рівно одне повернення", async () => {
  const user = await newUser();
  const id = await grant(user);
  const results = await Promise.all(Array.from({ length: 5 }, () => cancelPackageWithRefund(user, id)));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal((await refundsOf(user)).length, 1);
  assert.equal(await getBalance(user), 6400);
});

test("скасування: чужий пакет скасувати не можна", async () => {
  const owner = await newUser();
  const stranger = await newUser();
  const id = await grant(owner);
  assert.equal(await cancelPackageWithRefund(stranger, id), null);
  assert.equal(await getBalance(stranger), 0);
  assert.equal((await listClientPackages(owner)).length, 1);
});

test("скасування: пакет, що вже завершився, не скасовується й не повертає гроші", async () => {
  const user = await newUser();
  const id = await grant(user);
  await db.update(clientPackages).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(clientPackages.id, id));
  assert.equal(await cancelPackageWithRefund(user, id), null);
  assert.equal(await getBalance(user), 0);
});

test("скасування: неіснуючий id не ламається", async () => {
  const user = await newUser();
  assert.equal(await cancelPackageWithRefund(user, "no-such-package"), null);
});

test("скасування: після нього невикористані сеанси зникають, використані лишаються в історії", async () => {
  const user = await newUser();
  const id = await grant(user);
  await useSessions(id, 3);
  await cancelPackageWithRefund(user, id);
  const [credit] = await db.select().from(clientPackageCredits).where(eq(clientPackageCredits.clientPackageId, id));
  assert.equal(credit?.used, 3);
  assert.equal(credit?.total, 3);
});

test("скасування: операція записується в журнал дій із сумою повернення", async () => {
  const user = await newUser();
  const id = await grant(user);
  await useSessions(id, 2);
  await cancelPackageWithRefund(user, id);
  const rows = await db.select().from(auditLog).where(and(eq(auditLog.actorId, user), eq(auditLog.action, "package.cancelled")));
  assert.equal(rows.length, 1);
  assert.match(JSON.stringify(rows[0]?.details), /4800/);
});

test("скасування: сума в історії гаманця має опис із назвою пакета", async () => {
  const user = await newUser();
  const id = await grant(user);
  await cancelPackageWithRefund(user, id);
  assert.match((await refundsOf(user))[0]?.description ?? "", new RegExp(`Курс ${tag}`));
});

test("сповіщення: подія іде в email і в Telegram одночасно з однаковим змістом", async () => {
  const user = await newUser({ telegram: true });
  const mails: { to: string; subject: string; text: string }[] = [];
  const chats: { chatId: string; text: string }[] = [];
  const result = await deliverToUser(
    user,
    { title: "Пакет скасовано", body: "Повернено 5600 ₴", rows: [{ label: "Повернено", value: "5600 ₴" }] },
    {
      mail: async (mail) => void mails.push(mail),
      telegram: async (chatId, text) => (chats.push({ chatId, text }), { ok: true }),
    },
  );
  assert.deepEqual(result, { email: true, telegram: true });
  assert.equal(mails[0]?.to, `${user}@test.local`);
  assert.equal(chats[0]?.chatId, `chat-${user}`);
  for (const part of ["Пакет скасовано", "Повернено 5600 ₴", "5600 ₴"]) {
    assert.ok(mails[0]?.text.includes(part) && chats[0]?.text.includes(part), part);
  }
});

test("сповіщення: без підключеного Telegram лист усе одно йде, Telegram пропускається", async () => {
  const user = await newUser();
  let telegramCalls = 0;
  const result = await deliverToUser(user, { title: "t", body: "b" }, { mail: async () => undefined, telegram: async () => (telegramCalls++, { ok: true }) });
  assert.deepEqual(result, { email: true, telegram: false });
  assert.equal(telegramCalls, 0);
});

test("сповіщення: збій пошти не блокує Telegram, збій Telegram не блокує пошту", async () => {
  const user = await newUser({ telegram: true });
  const mailDown = await deliverToUser(user, { title: "t", body: "b" }, { mail: async () => Promise.reject(new Error("smtp down")), telegram: async () => ({ ok: true }) });
  assert.deepEqual(mailDown, { email: false, telegram: true });
  const telegramDown = await deliverToUser(user, { title: "t", body: "b" }, { mail: async () => undefined, telegram: async () => ({ ok: false, error: "network" }) });
  assert.deepEqual(telegramDown, { email: true, telegram: false });
  const telegramThrows = await deliverToUser(user, { title: "t", body: "b" }, { mail: async () => undefined, telegram: async () => Promise.reject(new Error("boom")) });
  assert.deepEqual(telegramThrows, { email: true, telegram: false });
});

test("сповіщення: невідомий користувач не ламає розсилку", async () => {
  const result = await deliverToUser(`ghost-${tag}`, { title: "t", body: "b" }, { mail: async () => undefined, telegram: async () => ({ ok: true }) });
  assert.deepEqual(result, { email: false, telegram: false });
});

test("сповіщення: notify() зберігає запис у кабінеті й дублює в пошту та Telegram (dev-скринька)", async () => {
  const user = await newUser({ telegram: true });
  await notify(user, `Тест ${tag}`, "Тіло повідомлення");
  const saved = await db.select().from(notifications).where(eq(notifications.userId, user));
  assert.equal(saved.length, 1);
  assert.ok(devOutbox().some((mail) => mail.to === `${user}@test.local` && mail.subject === `Тест ${tag}`));
  assert.ok(outbox.some((message) => message.chatId === `chat-${user}` && message.text.includes(`Тест ${tag}`)));
});

test("сповіщення: inAppOnly лишає тільки запис у кабінеті", async () => {
  const user = await newUser({ telegram: true });
  await notify(user, `Тихо ${tag}`, "тіло", { inAppOnly: true });
  assert.equal((await db.select().from(notifications).where(eq(notifications.userId, user))).length, 1);
  assert.ok(!devOutbox().some((mail) => mail.subject === `Тихо ${tag}`));
});

test("оплата карткою: успішне поповнення сповіщає про «Оплата пройшла» і в пошту, і в Telegram", async () => {
  const user = await newUser({ telegram: true });
  const payment = await createPayment({ userId: user, purpose: "topup", amount: 500 });
  await settlePayment(payment, "paid");
  const titles = (await db.select().from(notifications).where(eq(notifications.userId, user))).map((n) => n.title);
  assert.deepEqual(titles, ["Оплата пройшла"]);
  assert.ok(devOutbox().some((mail) => mail.to === `${user}@test.local` && mail.subject === "Оплата пройшла"));
  assert.ok(outbox.some((message) => message.chatId === `chat-${user}` && message.text.includes("500 ₴")));
});

test("оплата карткою: повторний виклик не шле друге сповіщення", async () => {
  const user = await newUser();
  const payment = await createPayment({ userId: user, purpose: "topup", amount: 700 });
  await Promise.all([settlePayment(payment, "paid"), settlePayment(payment, "paid")]);
  assert.equal((await db.select().from(notifications).where(eq(notifications.userId, user))).length, 1);
});

test("оплата карткою: відхилена оплата сповіщає «не пройшла», гроші не зараховано", async () => {
  const user = await newUser();
  const payment = await createPayment({ userId: user, purpose: "topup", amount: 900 });
  await settlePayment(payment, "failed");
  const [saved] = await db.select().from(notifications).where(eq(notifications.userId, user));
  assert.equal(saved?.title, "Оплата не пройшла");
  assert.equal(await getBalance(user), 0);
});

test("оплата карткою: куплений пакет активується і приходить сповіщення про покупку", async () => {
  const user = await newUser();
  const payment = await createPayment({ userId: user, purpose: "package", amount: 6400, refId: ids.pkg });
  await settlePayment(payment, "paid");
  assert.equal((await listClientPackages(user)).length, 1);
  const [saved] = await db.select().from(notifications).where(eq(notifications.userId, user));
  assert.match(saved?.body ?? "", /Покупка пакета/);
});
