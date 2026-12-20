import Link from "next/link";
import { notFound } from "next/navigation";
import { Headset, Lock, MessageCircle, Sparkles, UserRound } from "lucide-react";
import {
  canAccessConversation,
  getConversation,
  getMasterChatOptions,
  getSupportAccess,
  listConversations,
  listMessages,
  markRead,
} from "@/entities/chat";
import { getMasterById } from "@/entities/master";
import { getBalance } from "@/entities/wallet";
import { ChatThread, clientCanWrite, OpenChatButton, viewerFor } from "@/features/chat";
import { BuyButtons } from "@/features/purchase";
import { requireUser } from "@/shared/services/auth/session.service";
import { FREE_SUPPORT_DAYS, SUPPORT_DAYS, SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime } from "@/shared/utils/format.util";
import { Badge } from "@/shared/ui";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";

const sourceLabels = { trial: "безкоштовний період", package: "входить у пакет", subscription: "підписка" } as const;

// component
export async function MessagesPage() {
  const t = await getT();
  const locale = await getLocale();
  const user = await requireUser();
  const viewer = await viewerFor(user);
  const conversations = await listConversations(viewer);

  const inbox = (
    <section className="space-y-3">
      <h2 className="font-semibold">{user.role === "client" ? t("Мої розмови") : t("Звернення клієнтів")}</h2>
      {conversations.length === 0 && <p className="card text-sm text-muted">{t("Розмов поки немає.")}</p>}
      <ul className="space-y-2">
        {conversations.map((c) => (
          <li key={c.id}>
            <Link href={`/dashboard/messages/${c.id}`} className="card flex items-center gap-3 py-3 hover:bg-soft">
              {c.kind === "support" || !c.masterId || user.role !== "client" ? (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-soft text-brand">
                  {c.kind === "support" ? <Headset className="size-5" /> : <UserRound className="size-5" />}
                </span>
              ) : (
                <img src={`/api/masters/${c.masterId}/photo`} alt="" className="size-11 shrink-0 rounded-2xl object-cover" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">
                  {user.role === "client" ? (c.kind === "support" ? t("Підтримка Calma") : c.masterName) : c.clientName}
                </span>
                <span className="block text-xs text-muted">
                  {c.kind === "support" ? t("Підтримка") : t("Майстер {v1}", { v1: c.masterName ?? "" })}
                  {c.lastMessageAt && ` · ${formatDateTime(c.lastMessageAt, localeTags[locale])}`}
                </span>
              </span>
              {c.unread > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white dark:text-bg">{c.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  if (user.role !== "client") {
    // return
    return (
      <div className="space-y-6">
        <h1 className="page-title">{t("Повідомлення")}</h1>
        {inbox}
      </div>
    );
  }

  const [support, masters, balance] = await Promise.all([getSupportAccess(user.id), getMasterChatOptions(user.id), getBalance(user.id)]);
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t("Повідомлення")}</h1>
        <p className="text-sm text-muted">{t("Підтримка допоможе обрати процедуру й майстра, а ваш майстер дасть індивідуальні поради між сеансами.")}</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <section className={cn("card space-y-3", support.allowed && "border-brand/40")}>
            <div className="flex items-start gap-3">
              <Headset className="size-6 text-brand" />
              <div className="flex-1">
                <h2 className="font-semibold">{t("Підтримка Calma")}</h2>
                <p className="text-sm text-muted">
                  {support.allowed && support.source
                    ? t("Доступна до {v1} ({v2}).", { v1: support.until!.toLocaleDateString(localeTags[locale]), v2: t(sourceLabels[support.source]) })
                    : t("Перші {FREE_SUPPORT_DAYS} дні після реєстрації безкоштовно, далі {SUPPORT_PRICE} ₴ за {SUPPORT_DAYS} днів або в будь-якому пакеті.", { FREE_SUPPORT_DAYS, SUPPORT_PRICE, SUPPORT_DAYS })}
                </p>
              </div>
              {support.allowed ? <Badge tone="success">{t("Відкрито")}</Badge> : <Badge>{t("Закрито")}</Badge>}
            </div>
            {support.allowed ? (
              <OpenChatButton target={{ kind: "support" }} label={t("Написати в підтримку")} />
            ) : (
              <BuyButtons target={{ kind: "support" }} walletBalance={balance} price={SUPPORT_PRICE} />
            )}
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">{t("Мої майстри")}</h2>
            {masters.length === 0 && (
              <p className="card text-sm text-muted">
                {t("Чат з майстром з'явиться після першого візиту. Почніть із")}{" "}
                <Link href="/dashboard/onboarding" className="text-brand">
                  {t("підбору масажу")}</Link>
                .
              </p>
            )}
            {masters.map((m) => (
              <div key={m.masterId} className="card flex flex-col gap-3 sm:flex-row sm:items-center">
                <img src={`/api/masters/${m.masterId}/photo`} alt="" className="size-14 shrink-0 rounded-2xl object-cover" loading="lazy" />
                <span className="flex-1">
                  <span className="block font-medium">{t(m.masterName)}</span>
                  <span className="block text-xs text-muted">
                    {m.access.allowed
                      ? m.access.reason === "package"
                        ? t("Доступ відкрито пакетом")
                        : t("Доступ після консультації")
                      : t("Індивідуальні поради між сеансами: після консультації з майстром або з пакетом")}
                  </span>
                </span>
                {m.access.allowed ? (
                  <OpenChatButton target={{ kind: "master", masterId: m.masterId }} />
                ) : (
                  <Link href="/dashboard/packages" className="btn-outline">
                    <Lock className="size-4" /> {t("Відкрити доступ")}</Link>
                )}
              </div>
            ))}
          </section>
        </div>
        {inbox}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Sparkles className="size-3.5" /> {t("Листування шифрується в базі. Не надсилайте дані карток і паролі.")}</p>
    </div>
  );
}

export async function ConversationPage({ id }: { id: string }) {
  const t = await getT();
  const user = await requireUser();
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
            {t("Обрати пакет")}</Link>
        )}
      </ChatThread>
    </div>
  );
}
