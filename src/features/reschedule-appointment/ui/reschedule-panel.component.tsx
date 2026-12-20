"use client";

import { useEffect, useState, useTransition } from "react";
import { CalendarClock } from "lucide-react";
import { DatePicker } from "@/shared/ui";
import { formatTime } from "@/shared/utils/format.util";
import { cn } from "@/shared/utils/cn.util";
import { getRescheduleSlotsAction, rescheduleAppointmentAction } from "../api/reschedule-appointment.actions";
import { useT, useLocale, localeTags } from "@/shared/i18n";

// interface
type ReschedulePanelProps = { id: string };

// component
export function ReschedulePanel({ id }: ReschedulePanelProps) {
  const t = useT();
  const locale = useLocale();
  const today = new Date().toISOString().slice(0, 10);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const [done, setDone] = useState<{ date: string; time: string } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    let active = true;
    getRescheduleSlotsAction({ id, date }).then((result) => active && setSlots(result));
    return () => {
      active = false;
    };
  }, [open, id, date]);

  function confirm() {
    if (!selected) return;
    setError("");
    startTransition(async () => {
      const result = await rescheduleAppointmentAction({ id, date, startsAt: selected });
      if (result.ok) {
        setDone({ date, time: selected });
        setSelected("");
        setOpen(false);
      } else setError(result.error ?? t("Помилка"));
    });
  }

  // return
  return (
    <div className={open ? "order-last w-full" : ""}>
      <button
        className="btn-outline btn-sm"
        onClick={() => {
          setDone(null);
          setOpen((value) => !value);
        }}
      >
        <CalendarClock className="size-4" /> {t("Перенести")}</button>
      {done && (
        <p className="mt-2 rounded-xl bg-brand/10 p-2.5 text-sm text-brand">
          {t("Запис перенесено на {v1}, {v2}", {
            v1: new Date(`${done.date}T00:00:00`).toLocaleDateString(localeTags[locale], { day: "numeric", month: "long" }),
            v2: formatTime(new Date(done.time), localeTags[locale]),
          })}
          {t(". Новий час очікує підтвердження.")}
        </p>
      )}
      {open && (
        <div className="mt-3 space-y-3 rounded-xl border border-border p-3 text-sm">
          <DatePicker
            min={today}
            value={date}
            onValueChange={(next) => {
              setDate(next);
              setSelected("");
            }}
            className="max-w-56"
          />
          {slots.length === 0 && <p className="text-muted">{t("Немає вільного часу на цю дату")}</p>}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {slots.map((iso) => (
              <button
                key={iso}
                disabled={pending}
                onClick={() => setSelected(iso)}
                className={cn(
                  "h-9 rounded-lg border text-sm transition",
                  selected === iso ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:bg-soft",
                )}
              >
                {formatTime(new Date(iso), localeTags[locale])}
              </button>
            ))}
          </div>
          {selected && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-soft p-2.5">
              <span>
                {t("Нова дата:")}{" "}<b>{new Date(date).toLocaleDateString(localeTags[locale], { day: "numeric", month: "long" })}, {formatTime(new Date(selected), localeTags[locale])}</b>
              </span>
              <button className="btn-primary h-9 px-4 text-sm" disabled={pending} onClick={confirm}>
                {pending ? t("Переносимо…") : t("Підтвердити перенесення")}
              </button>
            </div>
          )}
          {error && <p className="text-danger">{t(error)}</p>}
        </div>
      )}
    </div>
  );
}
