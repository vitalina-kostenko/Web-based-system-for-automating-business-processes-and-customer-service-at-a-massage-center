import { desc, eq, and, count } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, notifications } from "@/shared/models";
import { deliverToUser, type Delivery } from "@/shared/services/notify/deliver.service";

type NotifyOptions = Pick<Delivery, "link" | "linkLabel" | "rows"> & { inAppOnly?: boolean; channels?: Parameters<typeof deliverToUser>[2] };

// Saves the notification in the account and duplicates it to email and Telegram.
export async function notify(userId: string, title: string, body = "", options: NotifyOptions = {}) {
  await db.insert(notifications).values({ id: randomUUID(), userId, title, body });
  if (options.inAppOnly) return;
  await deliverToUser(userId, { title, body: body || title, link: options.link, linkLabel: options.linkLabel, rows: options.rows }, options.channels).catch((error) =>
    console.error("[notify] delivery failed", error),
  );
}

export async function getNotifications(userId: string, limit = 8) {
  const [items, [unread]] = await Promise.all([
    db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit),
    db
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, false))),
  ]);
  return { items, unread: unread?.total ?? 0 };
}
