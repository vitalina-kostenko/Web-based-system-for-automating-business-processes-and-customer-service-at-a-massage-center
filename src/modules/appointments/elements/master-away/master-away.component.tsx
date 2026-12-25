"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { CalendarOff } from "lucide-react";
import { getReplacementsAction, replaceMasterAction } from "@/features/reschedule-appointment/api/reschedule-appointment.actions";
import { toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { appointmentId: string; manage: boolean }

type Replacement = Awaited<ReturnType<typeof getReplacementsAction>>[number];

// component
const MasterAwayComponent: FC<Readonly<IProps>> = (props) => {
  const { appointmentId, manage } = props;
  const t = useT();
  const router = useRouter();
  const [masters, setMasters] = useState<Replacement[] | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function load() {
    startTransition(async () => setMasters(await getReplacementsAction({ id: appointmentId })));
  }

  function choose(masterId: string) {
    setError("");

    startTransition(async () => {
      const result = await replaceMasterAction({ id: appointmentId, masterId });
      if (!result.ok) return setError(result.error);
      toast.success(t("The master is changed, the time is the same"));
      router.refresh();
    });
  }

  // return
  return (
    <div className="space-y-3 rounded-2xl border border-warn/40 bg-warn/10 p-4 text-sm">
      <p className="flex items-start gap-2 font-medium">
        <CalendarOff className="mt-0.5 size-4 shrink-0 text-warn" /> {t("The master is away on this day")}
      </p>
      <p className="text-muted">
        {manage
          ? t("Move the booking to another time or give it to another master.")
          : t("Move the booking to another time, choose another master or cancel: paid money comes back in full.")}
      </p>
      {!masters && (
        <button type="button" className="btn-outline btn-sm" disabled={pending} onClick={load}>{t("Another master at the same time")}</button>
      )}
      {masters?.length === 0 && <p>{t("Nobody else is free at this time. Choose another time.")}</p>}
      {masters && masters.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {masters.map((master) => (
            <li key={master.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3">
              <span className="min-w-0">
                <span className="block truncate font-medium">{t(master.name)}</span>
                <span className="block truncate text-xs text-muted">{t(master.specialty)}</span>
              </span>
              <button type="button" className="btn-primary btn-sm" disabled={pending} onClick={() => choose(master.id)}>{t("Choose")}</button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-danger" role="alert">{t(error)}</p>}
    </div>
  );
};

export default MasterAwayComponent;
