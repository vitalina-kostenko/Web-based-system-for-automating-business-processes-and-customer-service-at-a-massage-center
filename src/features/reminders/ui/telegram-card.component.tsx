"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Send } from "lucide-react";
import { createTelegramLinkAction, saveTelegramOptionsAction, unlinkTelegramAction } from "@/features/reminders/api/reminders.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";
import { FormMessageComponent } from "@/shared/components/form-message";
// interface
interface IProps { linked: boolean; username: string; configured: boolean; remindVisits: boolean; remindToBook: boolean }

// component
function TelegramCardComponent({ linked, username, configured, remindVisits, remindToBook }: IProps) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<ActionMessage>();
  const [url, setUrl] = useState("");
  const [options, setOptions] = useState({ remindVisits, remindToBook });

  function save(next: typeof options) {
    setOptions(next);
    startTransition(async () => {
      await saveTelegramOptionsAction(next);
    });
  }
  // return
  return (
    <div className="space-y-3">
      {linked ? (
        <>
          <p className="text-sm">
            {t("Підключено")}{username ? <> {t("як")}{" "}<b>@{t(username)}</b></> : ""}{t(". Бот надсилає нагадування і приймає команди: /visits, /auto, /stop.")}</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.remindVisits} onChange={(e) => save({ ...options, remindVisits: e.target.checked })} /> {t("Нагадувати про візити (за добу, з посиланням у Google Календар)")}</label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.remindToBook} onChange={(e) => save({ ...options, remindToBook: e.target.checked })} /> {t("Підказувати, коли час записатись")}</label>
          <button
            className="btn-outline text-sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await unlinkTelegramAction();
                router.refresh();
              })
            }
          >
            {t("Відключити Telegram")}</button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{t("Нагадування про візити й підказки «час записатись» прийдуть у Telegram. Керувати автозаписом можна командами прямо в чаті.")}</p>
          {!configured && <p className="text-sm text-warn">{t("Бот ще не підключено: власник центру має додати TELEGRAM_BOT_TOKEN (див. docs/telegram.md).")}</p>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
            <button
              className="btn-primary"
              disabled={pending || !configured}
              onClick={() =>
                startTransition(async () => {
                  const result = await createTelegramLinkAction();
                  if (!result.ok) return setMessage({ ok: false, text: result.error });
                  setUrl(result.url ?? "");
                  setMessage({ ok: true, text: result.message ?? "" });
                })
              }
            >
              <Send className="size-4" /> {t("Підключити Telegram")}</button>
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                {t("Відкрити бота й натиснути «Старт»")}{" "}<ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        </>
      )}
      <FormMessageComponent message={message} />
    </div>
  );
}

export default TelegramCardComponent;
