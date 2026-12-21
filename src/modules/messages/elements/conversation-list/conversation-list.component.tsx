import type { FC } from "react";
import Link from "next/link";
import { Headset, UserRound } from "lucide-react";
import type { listConversations } from "@/entities/chat";
import { formatDateTime } from "@/shared/utils/format.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  conversations: Awaited<ReturnType<typeof listConversations>>;
  isClient: boolean;
}

// component
const ConversationListComponent: FC<Readonly<IProps>> = async (props) => {
  const { conversations, isClient } = props;
  const t = await getT();
  const locale = await getLocale();

  // return
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{isClient ? t("My conversations") : t("Client requests")}</h2>
      {conversations.length === 0 && <EmptyStateComponent>{t("No conversations yet.")}</EmptyStateComponent>}
      <ul className="space-y-2">
        {conversations.map((c) => (
          <li key={c.id}>
            <Card as={Link} className="flex items-center gap-3 py-3 hover:bg-soft" href={`/dashboard/messages/${c.id}`}>
              {c.kind === "support" || !c.masterId || !isClient ? (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-soft text-brand">
                  {c.kind === "support" ? <Headset className="size-5" /> : <UserRound className="size-5" />}
                </span>
              ) : (
                <img src={`/api/masters/${c.masterId}/photo`} alt="" className="size-11 shrink-0 rounded-2xl object-cover" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">
                  {isClient ? (c.kind === "support" ? t("Calma support") : c.masterName) : c.clientName}
                </span>
                <span className="block text-xs text-muted">
                  {c.kind === "support" ? t("Support") : t("Master {v1}", { v1: c.masterName ?? "" })}
                  {c.lastMessageAt && ` · ${formatDateTime(c.lastMessageAt, LOCALE_TAGS[locale])}`}
                </span>
              </span>
              {c.unread > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white dark:text-bg">{c.unread}</span>}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ConversationListComponent;
