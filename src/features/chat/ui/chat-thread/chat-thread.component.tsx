"use client";

import { useEffect, useRef, useState, useTransition, type FC, type KeyboardEvent, type ReactNode } from "react";
import { Lock, SendHorizontal } from "lucide-react";
import { MESSAGE_MAX } from "@/entities/chat/client";
import { cn } from "@/shared/utils/cn.util";
import { sendMessageAction } from "@/features/chat/api/chat.actions";
import { LOCALE_TAGS, useLocale, useT } from "@/shared/i18n";
import { ROLE_NAMES } from "@/features/chat/ui/chat-thread/chat-thread.constants";

// interface
export interface IChatMessage { id: string; senderId: string; senderName: string; senderRole: string; body: string; createdAt: string }

interface IProps {
  conversationId: string;
  meId: string;
  initial: IChatMessage[];
  lockedReason?: string;
  compact?: boolean;
  children?: ReactNode;
}

function time(iso: string, tag: string) {
  return new Date(iso).toLocaleString(tag, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

// component
const ChatThreadComponent: FC<Readonly<IProps>> = (props) => {
  const { conversationId, meId, initial, lockedReason, compact = false, children } = props;
  const t = useT();
  const locale = useLocale();
  const [items, setItems] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const lastAt = useRef(initial.at(-1)?.createdAt);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [items.length]);

  useEffect(() => {
    let stopped = false;

    async function poll() {
      if (stopped || document.visibilityState !== "visible") return;
      const query = lastAt.current ? `?after=${encodeURIComponent(lastAt.current)}` : "";
      const response = await fetch(`/api/chat/${conversationId}${query}`, { cache: "no-store" }).catch(() => null);
      if (!response?.ok) return;
      const data = (await response.json()) as { messages: IChatMessage[] };

      if (data.messages.length) {
        lastAt.current = data.messages.at(-1)!.createdAt;

        setItems((current) => {
          const known = new Set(current.map((m) => m.id));

          return [...current, ...data.messages.filter((m) => !known.has(m.id))];
        });
      }
    }

    const timer = window.setInterval(poll, 3000);
    document.addEventListener("visibilitychange", poll);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [conversationId]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setError("");

    startTransition(async () => {
      const result = await sendMessageAction({ conversationId, body });
      if (!result.ok) return setError(result.error);
      setText("");
      const response = await fetch(`/api/chat/${conversationId}${lastAt.current ? `?after=${encodeURIComponent(lastAt.current)}` : ""}`, { cache: "no-store" });

      if (response.ok) {
        const data = (await response.json()) as { messages: IChatMessage[] };

        if (data.messages.length) {
          lastAt.current = data.messages.at(-1)!.createdAt;

          setItems((current) => {
            const known = new Set(current.map((m) => m.id));

            return [...current, ...data.messages.filter((m) => !known.has(m.id))];
          });
        }
      }
    });
  }

  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  // return
  return (
    <section className={cn("flex flex-col gap-3", compact ? "min-h-0 flex-1" : "card h-[calc(100dvh-13rem)] min-h-[420px] p-0")}>
      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {items.length === 0 && <p className="py-10 text-center text-sm text-muted">{t("Write the first message. We usually reply within an hour.")}</p>}
        {items.map((message) => {
          const mine = message.senderId === meId;

          return (
            <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[80%] space-y-1 rounded-2xl px-3.5 py-2", mine ? "rounded-br-md bg-brand text-white dark:text-bg" : "rounded-bl-md bg-soft")}>
                {!mine && (
                  <p className="text-xs font-medium opacity-80">
                    {t(message.senderName)} · {t(ROLE_NAMES[message.senderRole] ?? "")}
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words text-sm">{message.senderRole === "bot" ? t(message.body) : message.body}</p>
                <p className={cn("text-right text-[10px]", mine ? "opacity-80" : "text-muted")}>{time(message.createdAt, LOCALE_TAGS[locale])}</p>
              </div>
            </div>
          );
        })}
      </div>
      {lockedReason ? (
        <div className="space-y-3 border-t border-border p-4">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Lock className="size-4" /> {t(lockedReason)}
          </p>
          {children}
        </div>
      ) : (
        <div className="space-y-1 border-t border-border p-3">
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
              maxLength={MESSAGE_MAX}
              rows={compact ? 1 : 2}
              placeholder={t(compact ? "Message…" : "Message… (Enter to send, Shift+Enter for a new line)")}
              className="input h-auto min-h-11 flex-1 resize-none py-2"
            />
            <button className="btn-primary h-11 px-3" disabled={pending || !text.trim()} onClick={send} aria-label={t("Send")}>
              <SendHorizontal className="size-4" />
            </button>
          </div>
          {error && <p className="text-sm text-danger">{t(error)}</p>}
        </div>
      )}
    </section>
  );
};

export default ChatThreadComponent;
