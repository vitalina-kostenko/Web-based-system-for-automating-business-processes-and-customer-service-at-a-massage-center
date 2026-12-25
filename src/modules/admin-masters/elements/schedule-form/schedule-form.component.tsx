"use client";

import type { FC, FormEvent } from "react";
import { saveScheduleAction } from "@/features/manage-schedule/api/manage-schedule.actions";
import { Select } from "@/shared/ui";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";
import { DAYS, ORDER } from "@/modules/admin-masters/elements/schedule-form/schedule-form.constants";

// interface
interface IProps {
  masterId: string;
  schedule: { weekday: number; startMin: number; endMin: number }[];
}

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function timeOptions(extra: number[]) {
  const steps = Array.from({ length: 36 }, (_, i) => 360 + i * 30);

  return [...new Set([...steps, ...extra])].sort((a, b) => a - b).map(toTime);
}

// component
const ScheduleFormComponent: FC<Readonly<IProps>> = (props) => {
  const { masterId, schedule } = props;
  const t = useT();
  const { pending, run } = useActionToast();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => saveScheduleAction(masterId, form), "Schedule saved");
  }

  // return
  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="space-y-2.5">
        {ORDER.map((weekday) => {
          const row = schedule.find((s) => s.weekday === weekday);

          return (
            <div key={weekday} className="flex items-center gap-2 text-sm sm:gap-3">
              <label className="flex w-14 shrink-0 sm:w-16 items-center gap-2">
                <input type="checkbox" name={`day${weekday}`} defaultChecked={Boolean(row)} className="accent-brand" />
                {t(DAYS[weekday])}
              </label>
              <Select name={`start${weekday}`} defaultValue={toTime(row?.startMin ?? 540)} aria-label={t("Start")} className="min-w-0 flex-1 sm:w-28 sm:flex-none">
                {timeOptions(row ? [row.startMin] : []).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </Select>
              <span className="text-muted">{t("to")}</span>
              <Select name={`end${weekday}`} defaultValue={toTime(row?.endMin ?? 1080)} aria-label={t("End")} className="min-w-0 flex-1 sm:w-28 sm:flex-none">
                {timeOptions(row ? [row.endMin] : []).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </Select>
            </div>
          );
        })}
      </div>
      <button className="btn-primary" disabled={pending}>{t(pending ? "Saving..." : "Save schedule")}</button>
    </form>
  );
};

export default ScheduleFormComponent;
