import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import {
  appointments,
  clientPackages,
  conversations,
  db,
  masters,
  messages,
  services,
  subscriptions,
  user as userTable,
} from "@/shared/models";
import { decryptField, encryptField } from "@/shared/services/crypto/field-crypto.util";
import { CONSULTATION_TAG } from "@/shared/constants/wellness.constants";
import { masterChatAccess, supportAccess, type Viewer } from "../lib/access.util";

// constant
const SUPPORT_GREETING =
  "Вітаємо в підтримці Calma! 🌿 Напишіть, з чим потрібна допомога: підібрати процедуру, майстра чи пакет, змінити запис або розібратися з оплатою. Співробітник підтримки відповість найближчим часом, зазвичай протягом кількох хвилин у робочий час.";

export async function getConversation(id: string) {
  const [row] = await db.select().from(conversations).where(eq(conversations.id, id));
  return row ?? null;
}

export async function findOrCreateConversation(clientId: string, kind: "master" | "support", masterId: string | null) {
  const [existing] = await db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.clientId, clientId),
        eq(conversations.kind, kind),
        masterId ? eq(conversations.masterId, masterId) : isNull(conversations.masterId),
      ),
    );
  if (existing) return existing;
  const id = randomUUID();
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(conversations).values({ id, clientId, kind, masterId });
    if (kind === "support") {
      // Auto-greeting so the client is never met with an empty chat; marked read so it is not counted as a new request for support.
      await tx.insert(messages).values({
        id: randomUUID(),
        conversationId: id,
        senderId: "system",
        senderRole: "bot",
        senderName: "Calma",
        body: encryptField(SUPPORT_GREETING, "message.body")!,
        readAt: now,
        createdAt: now,
      });
    }
  });
  return (await getConversation(id))!;
}

export async function listConversations(viewer: Viewer) {
  const scope =
    viewer.role === "admin"
      ? undefined
      : viewer.role === "client"
        ? eq(conversations.clientId, viewer.id)
        : viewer.role === "support"
          ? eq(conversations.kind, "support")
          : viewer.masterId
            ? and(eq(conversations.kind, "master"), eq(conversations.masterId, viewer.masterId))
            : sql`false`;
  const rows = await db
    .select({ conversation: conversations, clientName: userTable.name, masterName: masters.name })
    .from(conversations)
    .leftJoin(userTable, eq(conversations.clientId, userTable.id))
    .leftJoin(masters, eq(conversations.masterId, masters.id))
    .where(scope)
    .orderBy(desc(sql`coalesce(${conversations.lastMessageAt}, ${conversations.createdAt})`));
  if (!rows.length) return [];
  const unread = await db
    .select({ conversationId: messages.conversationId, total: sql<number>`count(*)::int` })
    .from(messages)
    .where(
      and(
        inArray(messages.conversationId, rows.map((r) => r.conversation.id)),
        isNull(messages.readAt),
        ne(messages.senderId, viewer.id),
      ),
    )
    .groupBy(messages.conversationId);
  return rows.map((row) => ({
    ...row.conversation,
    clientName: row.clientName ?? "Клієнт",
    masterName: row.masterName,
    unread: unread.find((u) => u.conversationId === row.conversation.id)?.total ?? 0,
  }));
}

export async function listMessages(conversationId: string, after?: Date) {
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.conversationId, conversationId), after ? gt(messages.createdAt, after) : undefined))
    .orderBy(asc(messages.createdAt))
    .limit(200);
  return rows.map((row) => ({ ...row, body: decryptField(row.body, "message.body") ?? "" }));
}

export async function addMessage(input: { conversationId: string; senderId: string; senderRole: string; senderName: string; body: string }) {
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(messages).values({ id: randomUUID(), ...input, body: encryptField(input.body, "message.body")!, createdAt: now });
    await tx.update(conversations).set({ lastMessageAt: now }).where(eq(conversations.id, input.conversationId));
  });
}

export async function markRead(conversationId: string, viewerId: string) {
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.conversationId, conversationId), isNull(messages.readAt), ne(messages.senderId, viewerId)));
}

export async function unreadTotal(viewer: Viewer) {
  return (await listConversations(viewer)).reduce((sum, c) => sum + c.unread, 0);
}

export async function getSupportAccess(userId: string, userCreatedAt?: Date | null) {
  const [[sub], [pkg], [account]] = await Promise.all([
    db
      .select({ until: sql<Date | null>`max(${subscriptions.validUntil})` })
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.kind, "support"))),
    db
      .select({ until: sql<Date | null>`max(${clientPackages.purchasedAt} + make_interval(days => p.support_days))` })
      .from(clientPackages)
      .innerJoin(sql`packages p`, sql`p.id = ${clientPackages.packageId}`)
      .where(eq(clientPackages.userId, userId)),
    userCreatedAt ? Promise.resolve([{ createdAt: userCreatedAt }]) : db.select({ createdAt: userTable.createdAt }).from(userTable).where(eq(userTable.id, userId)),
  ]);
  return supportAccess({
    userCreatedAt: account?.createdAt ?? new Date(0),
    subscriptionUntil: sub?.until ? new Date(sub.until) : null,
    packageSupportUntil: pkg?.until ? new Date(pkg.until) : null,
  });
}

export async function getMasterChatOptions(userId: string) {
  const [visits, [activePackage]] = await Promise.all([
    db
      .select({ masterId: appointments.masterId, masterName: masters.name, status: appointments.status, tags: services.tags })
      .from(appointments)
      .innerJoin(masters, eq(appointments.masterId, masters.id))
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(and(eq(appointments.userId, userId), ne(appointments.status, "cancelled"))),
    db
      .select({ id: clientPackages.id })
      .from(clientPackages)
      .where(and(eq(clientPackages.userId, userId), gt(clientPackages.expiresAt, new Date())))
      .limit(1),
  ]);
  const byMaster = new Map<string, { masterId: string; masterName: string; completedConsultation: boolean }>();
  for (const visit of visits) {
    const entry = byMaster.get(visit.masterId) ?? { masterId: visit.masterId, masterName: visit.masterName, completedConsultation: false };
    if (visit.status === "completed" && visit.tags.includes(CONSULTATION_TAG)) entry.completedConsultation = true;
    byMaster.set(visit.masterId, entry);
  }
  return [...byMaster.values()].map((entry) => ({
    ...entry,
    access: masterChatAccess({ completedConsultation: entry.completedConsultation, activePackage: !!activePackage, visitedMaster: true }),
  }));
}
