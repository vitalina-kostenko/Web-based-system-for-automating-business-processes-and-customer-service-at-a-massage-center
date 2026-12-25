"use client";

import { useState, useTransition, type FC } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Maximize2, MessageCircle, X } from "lucide-react";
import { openSupportChatAction } from "@/features/chat/api/chat.actions";
import type { IDockConversation } from "@/modules/layout/elements/chat-dock/chat-dock.types";
import { DockConversationComponent } from "@/modules/layout/elements/dock-conversation";
import { DockListComponent } from "@/modules/layout/elements/dock-list";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";
import { CountBadge } from "@/shared/ui";

// interface
interface IProps { meId: string; isClient: boolean; conversations: IDockConversation[]; unread: number }

// component
const ChatDockComponent: FC<Readonly<IProps>> = (props) => {
  const { meId, isClient, conversations, unread } = props;
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [seen, setSeen] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const active = conversations.find((item) => item.id === activeId);
  const fresh = conversations.find((item) => item.unread > 0);
  const freshKey = fresh ? `${fresh.id}:${fresh.unread}` : "";

  if (pathname.startsWith("/dashboard/messages") || pathname.startsWith("/dashboard/pay/")) return null;

  const openConversation = (id: string) => {
    setActiveId(id);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setActiveId(null);
    setSeen(freshKey);
  };

  const writeToSupport = () =>
    startTransition(async () => {
      setError("");
      const result = await openSupportChatAction();
      if (!result.ok) return setError(result.error);
      if (result.id) openConversation(result.id);
    });

  if (!open) {
    // return
    return (
      <div className={cn("fixed right-4 z-20 flex max-w-[calc(100vw-2rem)] items-end gap-3 md:right-6", pathname === "/dashboard/book" ? "bottom-36 md:bottom-20 lg:bottom-6" : "bottom-24 md:bottom-6")}>
        {fresh && seen !== freshKey && (
          <div className="dock-in relative w-64 rounded-2xl rounded-br-sm border border-border bg-surface shadow-lg">
            <button type="button" className="block w-full rounded-2xl p-3 pr-9 text-left transition-colors hover:bg-soft" onClick={() => openConversation(fresh.id)}>
              <span className="block truncate text-sm font-semibold">{t(fresh.title)}</span>
              <span className="line-clamp-2 text-sm text-muted">{fresh.preview}</span>
            </button>

            <button type="button" className="absolute top-1.5 right-1.5 rounded-full p-1.5 text-muted hover:bg-soft" aria-label={t("Close")} onClick={() => setSeen(freshKey)}>
              <X className="size-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-transform hover:scale-105 dark:text-bg"
          aria-label={unread > 0 ? t("Open messages, unread: {n}", { n: unread }) : t("Open messages")}
          onClick={() => setOpen(true)}
        >
          <MessageCircle className="size-6" />
          {unread > 0 && <CountBadge count={unread} className="absolute -top-1 -right-1 ring-2 ring-bg" />}
        </button>
      </div>
    );
  }

  // return
  return (
    <section
      aria-label={t("Messages")}
      className="dock-in fixed inset-x-3 bottom-22 z-20 flex h-[min(32rem,calc(100dvh-9rem))] flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl md:inset-x-auto md:right-6 md:bottom-6 md:w-96"
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <header className="flex h-14 shrink-0 items-center gap-1 bg-[#1d4a3e] px-3 text-white">
        {activeId && (
          <button type="button" className="rounded-full p-2 hover:bg-white/15" aria-label={t("Back to the list")} onClick={() => setActiveId(null)}>
            <ArrowLeft className="size-5" />
          </button>
        )}

        <p className="min-w-0 flex-1 truncate px-1.5 font-semibold">{activeId ? t(active?.title ?? "Calma support") : t("Messages")}</p>

        <Link href={activeId ? `/dashboard/messages/${activeId}` : "/dashboard/messages"} className="rounded-full p-2 hover:bg-white/15" aria-label={t("Open in full size")} onClick={close}>
          <Maximize2 className="size-[18px]" />
        </Link>

        <button type="button" className="rounded-full p-2 hover:bg-white/15" aria-label={t("Close")} onClick={close}>
          <X className="size-5" />
        </button>
      </header>

      {activeId && <DockConversationComponent key={activeId} conversationId={activeId} meId={meId} />}
      {!activeId && conversations.length > 0 && <DockListComponent conversations={conversations} onOpen={setActiveId} />}

      {!activeId && conversations.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-sm text-muted">{t(isClient ? "No conversations yet. Support will help you choose a treatment and a master." : "No conversations yet.")}</p>

          {isClient && (
            <button type="button" className="btn-primary" disabled={pending} onClick={writeToSupport}>
              {t("Write to support")}
            </button>
          )}

          {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}
        </div>
      )}
    </section>
  );
};

export default ChatDockComponent;
