import type { FC } from "react";
import { Sparkles } from "lucide-react";
import { getMasterChatOptions, getSupportAccess, listConversations } from "@/entities/chat";
import { getBalance } from "@/entities/wallet";
import { viewerFor } from "@/features/chat";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { ConversationListComponent } from "@/modules/messages/elements/conversation-list";
import { ConversationViewComponent } from "@/modules/messages/elements/conversation-view";
import { MasterChatListComponent } from "@/modules/messages/elements/master-chat-list";
import { SupportAccessCardComponent } from "@/modules/messages/elements/support-access-card";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { conversationId?: string }

// module
const MessagesModule: FC<Readonly<IProps>> = async (props) => {
  const { conversationId } = props;
  const t = await getT();
  const user = await requireUser();

  if (conversationId) {
    // return
    return <ConversationViewComponent id={conversationId} user={user} />;
  }

  const isClient = user.role === "client";
  const conversations = await listConversations(await viewerFor(user));
  const inbox = <ConversationListComponent conversations={conversations} isClient={isClient} />;

  if (!isClient) {
    // return
    return (
      <div className="space-y-6">
        <PageTitle>{t("Messages")}</PageTitle>
        {inbox}
      </div>
    );
  }

  const [support, masters, balance] = await Promise.all([getSupportAccess(user.id), getMasterChatOptions(user.id), getBalance(user.id)]);

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Messages")}</PageTitle>
        <p className="text-sm text-muted">{t("Support will help you choose a treatment and a master, and your master will give personal advice between sessions.")}</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <SupportAccessCardComponent support={support} balance={balance} />
          <MasterChatListComponent masters={masters} />
        </div>
        {inbox}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Sparkles className="size-3.5" /> {t("Conversations are encrypted in the database. Do not send card details or passwords.")}
      </p>
    </div>
  );
};

export default MessagesModule;
