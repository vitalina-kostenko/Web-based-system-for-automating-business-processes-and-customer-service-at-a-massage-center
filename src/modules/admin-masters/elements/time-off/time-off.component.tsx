"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Trash2 } from "lucide-react";
import { addTimeOffAction, removeTimeOffAction } from "@/features/manage-schedule/api/time-off.actions";
import { REASONS } from "@/modules/admin-masters/elements/time-off/time-off.constants";
import { askConfirm, DatePicker, Select, toast } from "@/shared/ui";
import { TIME_OFF_LABELS } from "@/shared/constants/time-off.constants";
import { LOCALE_TAGS, useLocale, useT } from "@/shared/i18n";

// interface
interface IPeriod { id: string; fromDate: string; toDate: string; reason: keyof typeof TIME_OFF_LABELS; bookings: number }

interface IProps { masterId: string; today: string; periods: IPeriod[] }

type Reason = (typeof REASONS)[number];

// component
const TimeOffComponent: FC<Readonly<IProps>> = (props) => {
  const { masterId, today, periods } = props;
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState<Reason>("vacation");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE_TAGS[locale], { day: "numeric", month: "long", timeZone: "UTC" });

  function add() {
    setError("");

    startTransition(async () => {
      const result = await addTimeOffAction({ masterId, from, to: to || from, reason });
      if (!result.ok) return setError(result.error);
      toast.success(result.affected ? t("Days are closed. Clients notified: {count}", { count: result.affected }) : t("Days are closed for booking"));
      setFrom("");
      setTo("");
      router.refresh();
    });
  }

  async function remove(id: string) {
    const agreed = await askConfirm({ title: "Open these days for booking again?", text: "Clients who are still booked and the waiting list will get a message.", confirm: "Open the days" });
    if (!agreed) return;
    setError("");

    startTransition(async () => {
      const result = await removeTimeOffAction({ id });
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  // return
  return (
    <div className="space-y-4">
      {periods.length > 0 && (
        <ul className="space-y-2">
          {periods.map((period) => (
            <li key={period.id} className="flex items-center gap-3 rounded-xl bg-soft px-3 py-2.5 text-sm">
              <CalendarOff className="size-4 shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">
                  {day(period.fromDate)}{period.fromDate !== period.toDate && ` - ${day(period.toDate)}`}
                </span>
                <span className="block text-muted">
                  {t(TIME_OFF_LABELS[period.reason])}
                  {period.bookings > 0 && <span className="text-warn"> · {t("Bookings not moved yet: {count}", { count: period.bookings })}</span>}
                </span>
              </span>
              <button type="button" className="btn-ghost size-9 px-0" disabled={pending} aria-label={t("Remove the absence")} title={t("Remove the absence")} onClick={() => remove(period.id)}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <DatePicker
          value={from}
          min={today}
          placeholder={t("First day")}
          aria-label={t("First day")}
          onValueChange={(next) => {
            setFrom(next);
            if (to && to < next) setTo(next);
          }}
        />
        <DatePicker value={to} min={from || today} placeholder={t("Last day")} aria-label={t("Last day")} onValueChange={setTo} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Select value={reason} className="w-44" aria-label={t("Reason")} onValueChange={(value) => setReason(value as Reason)}>
          {REASONS.map((value) => (
            <option key={value} value={value}>{t(TIME_OFF_LABELS[value])}</option>
          ))}
        </Select>
        <button type="button" className="btn-primary" disabled={pending || !from} onClick={add}>{t("Close these days")}</button>
      </div>
      <p className="text-xs text-muted">{t("Clients who are already booked will get a message and can choose another time or another master.")}</p>
      {error && <p className="text-sm text-danger" role="alert">{t(error)}</p>}
    </div>
  );
};

export default TimeOffComponent;
