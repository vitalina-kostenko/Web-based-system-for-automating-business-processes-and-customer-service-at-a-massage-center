import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { eq, like, sql } from "drizzle-orm";
import { appointments, clientRatings, conversations, db, masters, messages, services, subscriptions, user } from "@/shared/models";
import {
  addMessage,
  findOrCreateConversation,
  getMasterChatOptions,
  getSupportAccess,
  listConversations,
  listInbox,
  listMessages,
  markRead,
} from "@/entities/chat";
import { getSyncVersion } from "@/features/live-sync";
import { getClientRatingSummaries, saveClientRating } from "@/entities/client-rating";

process.env.DATA_ENCRYPTION_KEY ??= "d41f8a2c6e0b9375a1c4e7f20b8d63a5c9e1f4072b6d8a3c5e7f9012b4d6e8a1";
const tag = randomUUID().slice(0, 8);
const ids = { client: `cl-${tag}`, old: `old-${tag}`, master: `m-${tag}`, consult: `sc-${tag}`, massage: `sm-${tag}` };

before(async () => {
  await db.insert(user).values([
    { id: ids.client, name: "Новий клієнт", email: `${ids.client}@t.local` },
    { id: ids.old, name: "Давній клієнт", email: `${ids.old}@t.local`, createdAt: new Date(Date.now() - 10 * 86_400_000) },
  ]);
  await db.insert(masters).values({ id: ids.master, name: "Майстер Тест", specialty: "t" });
  await db.insert(services).values([
    { id: ids.consult, name: "Консультація", durationMin: 30, price: 400, tags: ["consultation"] },
    { id: ids.massage, name: "Масаж", durationMin: 60, price: 800 },
  ]);
});

after(async () => {
  await db.delete(conversations).where(like(conversations.clientId, `%-${tag}`));
  await db.delete(clientRatings).where(like(clientRatings.clientId, `%-${tag}`));
  await db.delete(appointments).where(eq(appointments.masterId, ids.master));
  await db.delete(subscriptions).where(like(subscriptions.userId, `%-${tag}`));
  await db.delete(masters).where(eq(masters.id, ids.master));
  await db.delete(services).where(like(services.id, `%-${tag}`));
  await db.delete(user).where(like(user.id, `%-${tag}`));
});

const visit = (userId: string, serviceId: string, status: "completed" | "confirmed") =>
  db.insert(appointments).values({
    id: randomUUID(), userId, clientName: "x", clientEmail: "x@x", serviceId, masterId: ids.master,
    startsAt: new Date(Date.now() - 86_400_000), endsAt: new Date(), status, price: 100,
  }).returning({ id: appointments.id });

test("підтримка в базі: новий клієнт - пробний період; давній - закрито, після підписки відкрито", async () => {
  assert.equal((await getSupportAccess(ids.client)).source, "trial");
  assert.equal((await getSupportAccess(ids.old)).allowed, false);
  await db.insert(subscriptions).values({ id: randomUUID(), userId: ids.old, kind: "support", validUntil: new Date(Date.now() + 86_400_000) });
  assert.equal((await getSupportAccess(ids.old)).source, "subscription");
});

test("чат з майстром: звичайний масаж не відкриває, завершена консультація - відкриває", async () => {
  await visit(ids.client, ids.massage, "completed");
  assert.equal((await getMasterChatOptions(ids.client)).find((o) => o.masterId === ids.master)?.access.allowed, false);
  await visit(ids.client, ids.consult, "confirmed");
  assert.equal((await getMasterChatOptions(ids.client)).find((o) => o.masterId === ids.master)?.access.allowed, false);
  await visit(ids.client, ids.consult, "completed");
  assert.equal((await getMasterChatOptions(ids.client)).find((o) => o.masterId === ids.master)?.access.allowed, true);
});

test("розмова: одна на пару, повідомлення зашифровані в базі, непрочитані рахуються й скидаються", async () => {
  const a = await findOrCreateConversation(ids.client, "master", ids.master);
  const b = await findOrCreateConversation(ids.client, "master", ids.master);
  assert.equal(a.id, b.id);
  await addMessage({ conversationId: a.id, senderId: ids.client, senderRole: "client", senderName: "К", body: "болить поперек після тренування" });
  await addMessage({ conversationId: a.id, senderId: "staff-user", senderRole: "staff", senderName: "М", body: "Тепла ванна і розтяжка" });
  const [raw] = await db.select({ body: messages.body }).from(messages).where(eq(messages.conversationId, a.id)).limit(1);
  assert.ok(raw.body.startsWith("enc:v2:"));
  assert.equal((await listMessages(a.id))[0].body, "болить поперек після тренування");

  const clientView = await listConversations({ id: ids.client, role: "client" });
  assert.equal(clientView.find((c) => c.id === a.id)?.unread, 1);
  await markRead(a.id, ids.client);
  assert.equal((await listConversations({ id: ids.client, role: "client" })).find((c) => c.id === a.id)?.unread, 0);

  const masterView = await listConversations({ id: "staff-user", role: "staff", masterId: ids.master });
  assert.ok(masterView.some((c) => c.id === a.id));
  const otherMaster = await listConversations({ id: "x", role: "staff", masterId: "another" });
  assert.ok(!otherMaster.some((c) => c.id === a.id));
  const support = await listConversations({ id: "p", role: "support" });
  assert.ok(!support.some((c) => c.id === a.id));
});

test("нові повідомлення після мітки часу (для оновлення чату)", async () => {
  const conv = await findOrCreateConversation(ids.client, "support", null);
  await addMessage({ conversationId: conv.id, senderId: ids.client, senderRole: "client", senderName: "К", body: "перше" });
  const [first] = await listMessages(conv.id);
  await new Promise((r) => setTimeout(r, 15));
  await addMessage({ conversationId: conv.id, senderId: "p", senderRole: "support", senderName: "П", body: "друге" });
  const fresh = await listMessages(conv.id, new Date(first.createdAt.getTime() + 5));
  assert.deepEqual(fresh.map((m) => m.body), ["друге"]);
});

test("оцінка клієнта: одна на візит (повторна оновлює), підсумок спільний для всіх майстрів", async () => {
  const [v1] = await visit(ids.old, ids.massage, "completed");
  const [v2] = await visit(ids.old, ids.massage, "completed");
  const base = { clientId: ids.old, masterId: ids.master, raterId: "r" };
  await saveClientRating({ ...base, appointmentId: v1.id, punctuality: 2, politeness: 2, followsAdvice: 2, tags: ["late"] });
  await saveClientRating({ ...base, appointmentId: v1.id, punctuality: 4, politeness: 4, followsAdvice: 4, tags: [] });
  await saveClientRating({ ...base, appointmentId: v2.id, punctuality: 5, politeness: 5, followsAdvice: 5, tags: ["polite"] });
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(clientRatings).where(eq(clientRatings.clientId, ids.old));
  assert.equal(total, 2);
  const summary = (await getClientRatingSummaries([ids.old, ids.client])).get(ids.old)!;
  assert.equal(summary.average, 4.5);
  assert.deepEqual(summary.tags, { polite: 1 });
});

test("маленький чат: останнє повідомлення, хто написав, непрочитані й лише свої розмови", async () => {
  const conv = await findOrCreateConversation(ids.old, "master", ids.master);
  await addMessage({ conversationId: conv.id, senderId: ids.old, senderRole: "client", senderName: "К", body: "перше" });
  await new Promise((r) => setTimeout(r, 10));
  await addMessage({ conversationId: conv.id, senderId: "staff-user", senderRole: "staff", senderName: "М", body: "друге" });

  const find = async (viewer: Parameters<typeof listInbox>[0]) => (await listInbox(viewer)).find((item) => item.id === conv.id);
  const client = await find({ id: ids.old, role: "client" });
  assert.deepEqual([client?.lastText, client?.mine, client?.unread, client?.fromBot], ["друге", false, 1, false]);
  const master = await find({ id: "staff-user", role: "staff", masterId: ids.master });
  assert.deepEqual([master?.lastText, master?.mine, master?.unread], ["друге", true, 1]);

  assert.equal(await find({ id: ids.client, role: "client" }), undefined);
  assert.equal(await find({ id: "x", role: "staff", masterId: "another" }), undefined);
  assert.equal(await find({ id: "x", role: "staff", masterId: null }), undefined);
  assert.equal(await find({ id: "p", role: "support" }), undefined);

  const support = await findOrCreateConversation(ids.old, "support", null);
  const greeting = (await listInbox({ id: ids.old, role: "client" })).find((item) => item.id === support.id);
  assert.deepEqual([greeting?.fromBot, greeting?.unread], [true, 0]);
});

test("нове й прочитане повідомлення змінює версію синхронізації, чуже - ні", async () => {
  const me = { id: ids.old, name: "x", email: "x@x", role: "client" as const };
  const conv = await findOrCreateConversation(ids.old, "support", null);
  const start = await getSyncVersion(me);
  const foreign = await findOrCreateConversation(ids.client, "support", null);
  await addMessage({ conversationId: foreign.id, senderId: "p", senderRole: "support", senderName: "П", body: "не мені" });
  assert.equal(await getSyncVersion(me), start);
  await addMessage({ conversationId: conv.id, senderId: "p", senderRole: "support", senderName: "П", body: "відповідь" });
  const received = await getSyncVersion(me);
  assert.notEqual(received, start);
  await markRead(conv.id, ids.old);
  assert.notEqual(await getSyncVersion(me), received);
});
