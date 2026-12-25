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
  type DbExecutor,
} from "@/shared/models";
import { decryptField, encryptField } from "@/shared/services/crypto/field-crypto.util";
import { CONSULTATION_TAG, SUPPORT_DAYS } from "@/shared/constants/wellness.constants";
import { masterChatAccess, supportAccess, type IViewer } from "@/entities/chat/lib/access.util";

// constant
const DAY = 86_400_000;

const SUPPORT_GREETING =
  "Welcome to Calma support! 🌿 Tell us what you need help with: choosing a treatment, a master or a package, changing a booking or sorting out a payment. A support agent will reply shortly, usually within a few minutes during working hours.";

function readBody(value: string | null | undefined, fallback: string) {
  try {
    return decryptField(value, "message.body") ?? "";
  } catch {
    console.error("[chat] a message cannot be decrypted");

    return fallback;
  }
}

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

export async function listConversations(viewer: IViewer) {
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
    clientName: row.clientName ?? "Client",
    masterName: row.masterName,
    unread: unread.find((u) => u.conversationId === row.conversation.id)?.total ?? 0,
  }));
}

export async function listInbox(viewer: IViewer, limit = 30) {
  const rows = (await listConversations(viewer)).slice(0, limit);
  if (!rows.length) return [];

  const last = await db
    .selectDistinctOn([messages.conversationId], { conversationId: messages.conversationId, senderId: messages.senderId, senderRole: messages.senderRole, body: messages.body })
    .from(messages)
    .where(inArray(messages.conversationId, rows.map((row) => row.id)))
    .orderBy(messages.conversationId, desc(messages.createdAt));

  return rows.map((row) => {
    const message = last.find((item) => item.conversationId === row.id);

    return {
      ...row,
      lastText: readBody(message?.body, ""),
      fromBot: message?.senderRole === "bot",
      mine: message?.senderId === viewer.id,
    };
  });
}

export async function listMessages(conversationId: string, after?: Date) {
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.conversationId, conversationId), after ? gt(messages.createdAt, after) : undefined))
    .orderBy(asc(messages.createdAt))
    .limit(200);

  return rows.map((row) => ({ ...row, body: readBody(row.body, "…") }));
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

export async function unreadTotal(viewer: IViewer) {
  return (await listConversations(viewer)).reduce((sum, c) => sum + c.unread, 0);
}

export async function getSupportAccess(userId: string, userCreatedAt?: Date | null, executor: DbExecutor = db) {
  const [[sub], [pkg], [account]] = await Promise.all([
    executor
      .select({ until: sql<Date | null>`max(${subscriptions.validUntil})`.mapWith(subscriptions.validUntil) })
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.kind, "support"))),
    executor
      .select({ until: sql<Date | null>`max(least(${clientPackages.expiresAt}, ${clientPackages.purchasedAt} + make_interval(days => p.support_days)))`.mapWith(clientPackages.expiresAt) })
      .from(clientPackages)
      .innerJoin(sql`packages p`, sql`p.id = ${clientPackages.packageId}`)
      .where(eq(clientPackages.userId, userId)),
    userCreatedAt ? Promise.resolve([{ createdAt: userCreatedAt }]) : executor.select({ createdAt: userTable.createdAt }).from(userTable).where(eq(userTable.id, userId)),
  ]);

  return supportAccess({
    userCreatedAt: account?.createdAt ?? new Date(0),
    subscriptionUntil: sub?.until ?? null,
    packageSupportUntil: pkg?.until ?? null,
  });
}

export async function extendSupport(tx: DbExecutor, userId: string) {
  const { until } = await getSupportAccess(userId, null, tx);
  const from = Math.max(Date.now(), until?.getTime() ?? 0);
  await tx.insert(subscriptions).values({ id: randomUUID(), userId, kind: "support", validUntil: new Date(from + SUPPORT_DAYS * DAY) });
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
