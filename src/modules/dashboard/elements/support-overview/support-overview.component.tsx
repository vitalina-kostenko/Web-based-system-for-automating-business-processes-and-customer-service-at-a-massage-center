import type { FC } from "react";
import { MessagesSquare, Clock4, Hourglass, UserPlus } from "lucide-react";
import { listConversations, listMessages } from "@/entities/chat";
import { type ISessionUser } from "@/shared/services/auth/session.service";
import { AutoRefresh } from "@/shared/ui";
import { StatsGridComponent } from "@/shared/components/stats-grid";
import { getT } from "@/shared/i18n/get-t.server";
import DashboardGreetingComponent, { } from "@/modules/dashboard/elements/dashboard-greeting/dashboard-greeting.component";
import SupportInboxComponent, { } from "@/modules/dashboard/elements/support-inbox/support-inbox.component";

// interface
interface IProps { user: ISessionUser }

// component
const SupportOverviewComponent: FC<Readonly<IProps>> = async (props) => {
  const { user } = props;
  const t = await getT();
  const conversations = await listConversations({ id: user.id, role: "support" });
  const waiting = conversations.filter((c) => c.unread > 0);
  const queue = [...conversations].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0)).slice(0, 6);

  const items = await Promise.all(
    queue.map(async (c) => {
      const last = (await listMessages(c.id)).at(-1);

      return { id: c.id, clientName: c.clientName, unread: c.unread, preview: last ? t("{v1}{body}", { v1: last.senderRole === "support" || last.senderRole === "admin" ? "You:" : "", body: last.body }) : "", at: last?.createdAt ?? null };
    }),
  );

  // return
  return (
    <>
      <AutoRefresh seconds={20} />
      <DashboardGreetingComponent
        name={user.name}
        subtitle={t("Help clients choose a treatment, a master and a package")}
        actions={[{ href: "/dashboard/messages", label: t("Requests"), icon: MessagesSquare, primary: true }]}
      />
      <StatsGridComponent
        stats={[
          { label: t("Waiting for a reply"), info: t("Conversations where the client wrote and you have not read the message yet. Reply to these first."), value: waiting.length, icon: Hourglass, accent: waiting.length > 0 },
          { label: t("Total requests"), info: t("How many clients have ever written to support."), value: conversations.length, icon: MessagesSquare },
          { label: t("Unread messages"), info: t("The total number of new messages in all conversations."), value: conversations.reduce((s, c) => s + c.unread, 0), icon: Clock4 },
          { label: t("New today"), info: t("New conversations clients opened today."), value: conversations.filter((c) => c.createdAt.toDateString() === new Date().toDateString()).length, icon: UserPlus },
        ]}
      />
      <SupportInboxComponent items={items} />
    </>
  );
};

export default SupportOverviewComponent;
