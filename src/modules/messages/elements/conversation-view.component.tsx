import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { canAccessConversation, getConversation, listMessages, markRead } from "@/entities/chat";
import { getMasterById } from "@/entities/master";
import { getBalance } from "@/entities/wallet";
import { ChatThread, clientCanWrite, viewerFor } from "@/features/chat";
import { BuyButtons } from "@/features/purchase";
import type { SessionUser } from "@/shared/services/auth/session.service";
import { SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type ConversationViewProps = { id: string; user: SessionUser };

// component
export async function ConversationView({ id, user }: ConversationViewProps) {
  const t = await getT();
  const viewer = await viewerFor(user);
  const conversation = await getConversation(id);
  if (!conversation || !canAccessConversation(conversation, viewer)) notFound();
  await markRead(id, user.id);
  const [items, master] = await Promise.all([listMessages(id), conversation.masterId ? getMasterById(conversation.masterId) : null]);
  const check = user.role === "client" ? await clientCanWrite(user.id, conversation.kind, conversation.masterId) : { ok: true as const };
  const balance = user.role === "client" && !check.ok ? await getBalance(user.id) : 0;
  const title = conversation.kind === "support" ? t("Підтримка Calma") : (master?.name ?? t("Майстер"));
  // return
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/messages" className="btn-ghost px-2" aria-label={t("До списку")}>
          ←
        </Link>
        <MessageCircle className="size-5 text-brand" />
        <h1 className="text-lg font-semibold">{t(title)}</h1>
      </div>
      <ChatThread
        conversationId={id}
        meId={user.id}
        initial={items.map((m) => ({ id: m.id, senderId: m.senderId, senderName: m.senderName, senderRole: m.senderRole, body: m.body, createdAt: m.createdAt.toISOString() }))}
        lockedReason={check.ok ? undefined : check.error}
      >
        {!check.ok && conversation.kind === "support" && <BuyButtons target={{ kind: "support" }} walletBalance={balance} price={SUPPORT_PRICE} />}
        {!check.ok && conversation.kind === "master" && (
          <Link href="/dashboard/packages" className="btn-primary">
            {t("Обрати пакет")}
          </Link>
        )}
      </ChatThread>
    </div>
  );
}
