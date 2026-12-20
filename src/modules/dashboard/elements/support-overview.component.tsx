import { MessagesSquare, Clock4, Hourglass, UserPlus } from "lucide-react";
import { listConversations, listMessages } from "@/entities/chat";
import { type SessionUser } from "@/shared/services/auth/session.service";
import { AutoRefresh } from "@/shared/ui";
import { StatsGrid } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import { DashboardGreeting } from "./dashboard-greeting.component";
import { SupportInbox } from "./support-inbox.component";

// component
export async function SupportOverview({ user }: { user: SessionUser }) {
  const t = await getT();
  const conversations = await listConversations({ id: user.id, role: "support" });
  const waiting = conversations.filter((c) => c.unread > 0);
  const queue = [...conversations].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0)).slice(0, 6);
  const items = await Promise.all(
    queue.map(async (c) => {
      const last = (await listMessages(c.id)).at(-1);
      return { id: c.id, clientName: c.clientName, unread: c.unread, preview: last ? t("{v1}{body}", { v1: last.senderRole === "support" || last.senderRole === "admin" ? "Ви: " : "", body: last.body }) : "", at: last?.createdAt ?? null };
    }),
  );
  // return
  return (
    <>
      <AutoRefresh seconds={20} />
      <DashboardGreeting
        name={user.name}
        subtitle={t("Допомагайте клієнтам обрати процедуру, майстра й пакет")}
        actions={[{ href: "/dashboard/messages", label: t("Звернення"), icon: MessagesSquare, primary: true }]}
      />
      <StatsGrid
        stats={[
          { label: t("Чекають відповіді"), info: t("Діалоги, де клієнт написав, а ви ще не прочитали повідомлення. Відповідайте першими на ці звернення."), value: waiting.length, icon: Hourglass, accent: waiting.length > 0 },
          { label: t("Усього звернень"), info: t("Скільки клієнтів коли-небудь писало в підтримку."), value: conversations.length, icon: MessagesSquare },
          { label: t("Непрочитаних повідомлень"), info: t("Загальна кількість нових повідомлень у всіх діалогах."), value: conversations.reduce((s, c) => s + c.unread, 0), icon: Clock4 },
          { label: t("Сьогодні нових"), info: t("Нові діалоги, які клієнти відкрили сьогодні."), value: conversations.filter((c) => c.createdAt.toDateString() === new Date().toDateString()).length, icon: UserPlus },
        ]}
      />
      <SupportInbox items={items} />
    </>
  );
}
