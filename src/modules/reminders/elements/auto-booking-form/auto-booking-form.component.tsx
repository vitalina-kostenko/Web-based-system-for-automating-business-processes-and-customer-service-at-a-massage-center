"use client";

import { Select } from "@/shared/ui";
import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { describeSchedule, MAX_EVERY_DAYS } from "@/entities/auto-booking/client";
import { removeAutoBookingAction, saveAutoBookingAction } from "@/features/reminders/api/reminders.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps {
  services: { id: string; name: string }[];
  masters: { id: string; name: string; serviceIds: string[] }[];
  initial: { enabled: boolean; everyDays: number; time: string; serviceId: string; masterId: string | null; nextDate: string; lastResult: string } | null;
  defaultServiceId: string;
}

// component
const AutoBookingFormComponent: FC<Readonly<IProps>> = (props) => {
  const { services, masters, initial, defaultServiceId } = props;
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<ActionMessage>();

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
          setMessage(result.ok ? { ok: true, text: result.message ?? t("Saved") } : { ok: false, text: result.error });
          router.refresh();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          {t("Service")}<Select className="mt-1" value={form.serviceId} onValueChange={(v) => setForm({ ...form, serviceId: v, masterId: "" })}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-sm">
          {t("Master")}<Select className="mt-1" value={form.masterId} onValueChange={(v) => setForm({ ...form, masterId: v })}>
            <option value="">{t("Anyone available in my city")}</option>
            {available.map((m) => (
              <option key={m.id} value={m.id}>
                {t(m.name)}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-sm">
          {t("Every N days (1–")}{MAX_EVERY_DAYS})
          <input className="input mt-1" type="number" min={1} max={MAX_EVERY_DAYS} value={form.everyDays} onChange={(e) => setForm({ ...form, everyDays: Number(e.target.value) })} />
        </label>
        <label className="text-sm">
          {t("Preferred time")}<input className="input mt-1" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> {t("Auto-booking enabled")}</label>
      <p className="text-xs text-muted">
        {t("A booking is created only if there is a free slot within an hour of the preferred time. Payment: from a package first, then from the wallet, otherwise on site. You can cancel for free under the centre's rules.")}</p>
      {initial && (
        <p className="text-sm text-muted">
          {t("Now:")}{" "}{t(describeSchedule(initial.everyDays, initial.time))}{t(". The next visit is planned for")}{" "}{t(initial.nextDate)}.{initial.lastResult ? t("Last result: {lastResult}.", { lastResult: initial.lastResult }) : ""}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          {t("Save")}</button>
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
            {t("Delete auto-booking")}</button>
        )}
        <FormMessageComponent message={message} />
      </div>
    </form>
  );
};

export default AutoBookingFormComponent;
