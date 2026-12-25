"use client";

import { useState, useTransition, type FC } from "react";
import type { AppointmentStatus } from "@/entities/appointment/client";
import { toggleLateArrivalAction, updateStatusAction } from "@/features/manage-appointment/api/manage-appointment.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  id: string;
  status: AppointmentStatus;
  canManage: boolean;
  startsAt?: Date;
  arrivedLate?: boolean;
  started?: boolean;
}

// component
const StatusActionsComponent: FC<Readonly<IProps>> = (props) => {
  const { id, status, canManage, startsAt, arrivedLate, started = false } = props;
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function change(next: AppointmentStatus) {
    if (next === "cancelled" && !canManage && startsAt && startsAt.getTime() - Date.now() < 24 * 3_600_000) {
      if (!window.confirm(t("The visit is in less than 24 hours. Cancelling will lower your reliability rating. Cancel anyway?"))) return;
    }

    if (next === "no_show" && !window.confirm(t("Mark as no-show? An unpaid visit will be charged to the client's wallet."))) return;
    setError("");

    startTransition(async () => {
      const result = await updateStatusAction({ id, status: next });
      if (!result.ok) setError(result.error);
    });
  }

  if (status === "completed") {
    if (!canManage) return null;

    // return
    return (
      <label className="flex items-center gap-1.5 text-xs text-muted">
        <input
          type="checkbox"
          checked={!!arrivedLate}
          disabled={pending}
          onChange={() => startTransition(async () => void (await toggleLateArrivalAction({ id })))}
        />
        {t("Was late")}</label>
    );
  }

  if (status === "cancelled" || status === "no_show") return null;

  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1">
        {canManage && status === "pending" && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("confirmed")}>
            {t("Confirm")}</button>
        )}
        {canManage && status === "confirmed" && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("completed")}>
            {t("Complete")}</button>
        )}
        {canManage && status === "confirmed" && started && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("no_show")}>
            {t("No-show")}</button>
        )}
        {(canManage || !started) && (
          <button className="btn-danger btn-sm" disabled={pending} onClick={() => change("cancelled")}>
            {t("Cancel")}</button>
        )}
      </div>
      {error && <p className="text-xs text-danger">{t(error)}</p>}
    </div>
  );
};

export default StatusActionsComponent;
