import { listInbox } from "@/entities/chat";
import { viewerFor } from "@/features/chat";
import type { IDockConversation } from "@/modules/layout/elements/chat-dock/chat-dock.types";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import type { ISessionUser } from "@/shared/services/auth/session.service";
import { formatChatTime } from "@/shared/utils/format.util";

// constant
const PREVIEW_LENGTH = 90;

export async function loadDock(user: ISessionUser): Promise<{ conversations: IDockConversation[]; unread: number }> {
  const [rows, locale, t] = await Promise.all([viewerFor(user).then((viewer) => listInbox(viewer)), getLocale(), getT()]);
  const isClient = user.role === "client";

  const conversations = rows.map((row) => ({
    id: row.id,
    title: isClient ? (row.kind === "support" ? "Calma support" : (row.masterName ?? "Master")) : row.clientName,
    photo: isClient && row.masterId ? `/api/masters/${row.masterId}/photo` : null,
    support: isClient && row.kind === "support",
    preview: (row.fromBot ? t(row.lastText) : row.lastText).slice(0, PREVIEW_LENGTH),
    mine: row.mine,
    time: formatChatTime(row.lastMessageAt ?? row.createdAt, LOCALE_TAGS[locale]),
    unread: row.unread,
  }));

  return { conversations, unread: conversations.reduce((sum, item) => sum + item.unread, 0) };
}
