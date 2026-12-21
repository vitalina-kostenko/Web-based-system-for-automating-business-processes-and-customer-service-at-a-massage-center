import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db, reminderLog, telegramLinks, telegramLinkTokens, type DbExecutor } from "@/shared/models";
import { hashToken, LINK_TOKEN_TTL_MS, newLinkToken } from "@/entities/telegram/lib/token.util";

export type TelegramLink = typeof telegramLinks.$inferSelect;

export async function getLink(userId: string, executor: DbExecutor = db) {
  const [row] = await executor.select().from(telegramLinks).where(eq(telegramLinks.userId, userId));

  return row ?? null;
}

export async function getLinkByChat(chatId: string) {
  const [row] = await db.select().from(telegramLinks).where(eq(telegramLinks.chatId, chatId));

  return row ?? null;
}

export async function listLinks() {
  return db.select().from(telegramLinks);
}

export async function createLinkToken(userId: string, now = new Date()) {
  const { token, hash } = newLinkToken();

  await db.transaction(async (tx) => {
    await tx.delete(telegramLinkTokens).where(eq(telegramLinkTokens.userId, userId));
    await tx.delete(telegramLinkTokens).where(lt(telegramLinkTokens.expiresAt, now));
    await tx.insert(telegramLinkTokens).values({ tokenHash: hash, userId, expiresAt: new Date(now.getTime() + LINK_TOKEN_TTL_MS) });
  });

  return token;
}

export async function consumeLinkToken(token: string, chat: { chatId: string; username: string }, now = new Date()) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .delete(telegramLinkTokens)
      .where(and(eq(telegramLinkTokens.tokenHash, hashToken(token)), gt(telegramLinkTokens.expiresAt, now)))
      .returning({ userId: telegramLinkTokens.userId });

    if (!row) return null;
    await tx.delete(telegramLinks).where(eq(telegramLinks.chatId, chat.chatId));

    await tx
      .insert(telegramLinks)
      .values({ userId: row.userId, chatId: chat.chatId, username: chat.username })
      .onConflictDoUpdate({ target: telegramLinks.userId, set: { chatId: chat.chatId, username: chat.username } });

    return row.userId;
  });
}

export async function unlinkUser(userId: string) {
  await db.delete(telegramLinks).where(eq(telegramLinks.userId, userId));
  await db.delete(telegramLinkTokens).where(eq(telegramLinkTokens.userId, userId));
}

export async function setLinkOptions(userId: string, patch: Partial<Pick<TelegramLink, "remindVisits" | "remindToBook">>) {
  await db.update(telegramLinks).set(patch).where(eq(telegramLinks.userId, userId));
}

export async function claimReminder(key: string, executor: DbExecutor = db) {
  const rows = await executor.insert(reminderLog).values({ key }).onConflictDoNothing().returning({ key: reminderLog.key });

  return rows.length > 0;
}

export async function releaseReminder(key: string) {
  await db.delete(reminderLog).where(eq(reminderLog.key, key));
}

export async function sentKeys(keys: string[]) {
  if (!keys.length) return new Set<string>();
  const rows = await db.select({ key: reminderLog.key }).from(reminderLog).where(inArray(reminderLog.key, keys));

  return new Set(rows.map((r) => r.key));
}

export async function setLinkLocale(userId: string, locale: string) {
  await db.update(telegramLinks).set({ locale }).where(eq(telegramLinks.userId, userId));
}
