import type { FC } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { canAccessConversation, getConversation, listMessages, markRead } from "@/entities/chat";
import { getMasterById } from "@/entities/master";
import { getBalance } from "@/entities/wallet";
import { ChatThreadComponent } from "@/modules/messages/elements/chat-thread";
import { clientCanWrite, viewerFor } from "@/features/chat";
import { BuyButtonsComponent } from "@/features/purchase/ui/buy-buttons";
import type { ISessionUser } from "@/shared/services/auth/session.service";
import { SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { id: string; user: ISessionUser }

// component
const ConversationViewComponent: FC<Readonly<IProps>> = async (props) => {
  const { id, user } = props;
  const t = await getT();
  const viewer = await viewerFor(user);
  const conversation = await getConversation(id);
  if (!conversation || !canAccessConversation(conversation, viewer)) notFound();
  await markRead(id, user.id);
  const [items, master] = await Promise.all([listMessages(id), conversation.masterId ? getMasterById(conversation.masterId) : null]);
  const check = user.role === "client" ? await clientCanWrite(user.id, conversation.kind, conversation.masterId) : { ok: true as const };
  const balance = user.role === "client" && !check.ok ? await getBalance(user.id) : 0;
  const title = conversation.kind === "support" ? t("Calma support") : (master?.name ?? t("Master"));

  // return
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/messages" className="btn-ghost px-2" aria-label={t("Back to the list")}>
          ←
        </Link>
        <MessageCircle className="size-5 text-brand" />
        <h1 className="text-lg font-semibold">{t(title)}</h1>
      </div>
      <ChatThreadComponent
        conversationId={id}
        meId={user.id}
        initial={items.map((m) => ({ id: m.id, senderId: m.senderId, senderName: m.senderName, senderRole: m.senderRole, body: m.body, createdAt: m.createdAt.toISOString() }))}
        lockedReason={check.ok ? undefined : check.error}
      >
        {!check.ok && conversation.kind === "support" && <BuyButtonsComponent target={{ kind: "support" }} walletBalance={balance} price={SUPPORT_PRICE} />}
        {!check.ok && conversation.kind === "master" && (
          <Link href="/dashboard/packages" className="btn-primary">
            {t("Choose a package")}
          </Link>
        )}
      </ChatThreadComponent>
    </div>
  );
};

export default ConversationViewComponent;
