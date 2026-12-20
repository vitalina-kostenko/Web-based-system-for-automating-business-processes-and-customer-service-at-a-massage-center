"use client";

import { Select } from "@/shared/ui";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Send } from "lucide-react";
import { describeSchedule, MAX_EVERY_DAYS } from "@/entities/auto-booking/client";
import {
  createTelegramLinkAction,
  removeAutoBookingAction,
  saveAutoBookingAction,
  saveTelegramOptionsAction,
  unlinkTelegramAction,
} from "../api/reminders.actions";
import { useT } from "@/shared/i18n";

type Msg = { ok: boolean; text: string } | undefined;
const note = (m: Msg) => m && <p className={m.ok ? "text-sm text-brand" : "text-sm text-danger"}>{m.text}</p>;

// component
export function TelegramCard({ linked, username, configured, remindVisits, remindToBook }: { linked: boolean; username: string; configured: boolean; remindVisits: boolean; remindToBook: boolean }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Msg>();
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
      {note(message)}
    </div>
  );
}

type AutoProps = {
  services: { id: string; name: string }[];
  masters: { id: string; name: string; serviceIds: string[] }[];
  initial: { enabled: boolean; everyDays: number; time: string; serviceId: string; masterId: string | null; nextDate: string; lastResult: string } | null;
  defaultServiceId: string;
};

export function AutoBookingForm({ services, masters, initial, defaultServiceId }: AutoProps) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Msg>();
  const [form, setForm] = useState({
    enabled: initial?.enabled ?? true,
    everyDays: initial?.everyDays ?? 20,
    time: initial?.time ?? "18:00",
    serviceId: initial?.serviceId ?? defaultServiceId,
    masterId: initial?.masterId ?? "",
  });
  const available = masters.filter((m) => m.serviceIds.includes(form.serviceId));
  // return
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await saveAutoBookingAction({ ...form, masterId: form.masterId || null });
          setMessage(result.ok ? { ok: true, text: result.message ?? t("Збережено") } : { ok: false, text: result.error });
          router.refresh();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          {t("Послуга")}<Select className="mt-1" value={form.serviceId} onValueChange={(v) => setForm({ ...form, serviceId: v, masterId: "" })}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-sm">
          {t("Майстер")}<Select className="mt-1" value={form.masterId} onValueChange={(v) => setForm({ ...form, masterId: v })}>
            <option value="">{t("Будь-який вільний у моєму місті")}</option>
            {available.map((m) => (
              <option key={m.id} value={m.id}>
                {t(m.name)}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-sm">
          {t("Кожні N днів (1–")}{MAX_EVERY_DAYS})
          <input className="input mt-1" type="number" min={1} max={MAX_EVERY_DAYS} value={form.everyDays} onChange={(e) => setForm({ ...form, everyDays: Number(e.target.value) })} />
        </label>
        <label className="text-sm">
          {t("Бажаний час")}<input className="input mt-1" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> {t("Автозапис увімкнено")}</label>
      <p className="text-xs text-muted">
        {t("Запис створюється, лише якщо є вільне вікно не далі ніж за годину від бажаного часу. Оплата: спершу з пакета, далі з гаманця, інакше на місці. Скасувати запис можна безкоштовно за правилами центру.")}</p>
      {initial && (
        <p className="text-sm text-muted">
          {t("Зараз:")}{" "}{t(describeSchedule(initial.everyDays, initial.time))}{t(". Наступний візит планується на")}{" "}{t(initial.nextDate)}.{initial.lastResult ? t(" Останній результат: {lastResult}.", { lastResult: initial.lastResult }) : ""}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          {t("Зберегти")}</button>
        {initial && (
          <button
            type="button"
            className="btn-outline"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await removeAutoBookingAction();
                router.refresh();
              })
            }
          >
            {t("Видалити автозапис")}</button>
        )}
        {note(message)}
      </div>
    </form>
  );
}
