"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Send } from "lucide-react";
import { createTelegramLinkAction, saveTelegramOptionsAction, unlinkTelegramAction } from "@/features/reminders/api/reminders.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { linked: boolean; username: string; configured: boolean; remindVisits: boolean; remindToBook: boolean }

// component
const TelegramCardComponent: FC<Readonly<IProps>> = (props) => {
  const { linked, username, configured, remindVisits, remindToBook } = props;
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
            {t("Connected")}{username ? <> {t("as")}{" "}<b>@{t(username)}</b></> : ""}{t(". The bot sends reminders and accepts commands: /visits, /auto, /stop.")}</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.remindVisits} onChange={(e) => save({ ...options, remindVisits: e.target.checked })} /> {t("Remind me about visits (a day ahead, with a Google Calendar link)")}</label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.remindToBook} onChange={(e) => save({ ...options, remindToBook: e.target.checked })} /> {t("Suggest when it is time to book")}</label>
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
            {t("Disconnect Telegram")}</button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{t("Visit reminders and \"time to book\" hints will arrive in Telegram. You can manage auto-booking with commands right in the chat.")}</p>
          {!configured && <p className="text-sm text-warn">{t("The bot is not connected yet: the centre owner must add TELEGRAM_BOT_TOKEN (see docs/telegram.md).")}</p>}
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
              <Send className="size-4" /> {t("Connect Telegram")}</button>
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                {t("Open the bot and press \"Start\"")}{" "}<ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        </>
      )}
      <FormMessageComponent message={message} />
    </div>
  );
};

export default TelegramCardComponent;
