import { Sparkles } from "lucide-react";
import { getMasterChatOptions, getSupportAccess, listConversations } from "@/entities/chat";
import { getBalance } from "@/entities/wallet";
import { viewerFor } from "@/features/chat";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { ConversationListComponent, ConversationViewComponent, MasterChatListComponent, SupportAccessCardComponent } from "@/modules/messages/elements";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { conversationId?: string }

// component
async function MessagesPageComponent({ conversationId }: IProps) {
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
        <PageTitle>{t("Повідомлення")}</PageTitle>
        {inbox}
      </div>
    );
  }

  const [support, masters, balance] = await Promise.all([getSupportAccess(user.id), getMasterChatOptions(user.id), getBalance(user.id)]);
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Повідомлення")}</PageTitle>
        <p className="text-sm text-muted">{t("Підтримка допоможе обрати процедуру й майстра, а ваш майстер дасть індивідуальні поради між сеансами.")}</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <SupportAccessCardComponent support={support} balance={balance} />
          <MasterChatListComponent masters={masters} />
        </div>
        {inbox}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Sparkles className="size-3.5" /> {t("Листування шифрується в базі. Не надсилайте дані карток і паролі.")}
      </p>
    </div>
  );
}

export default MessagesPageComponent;
