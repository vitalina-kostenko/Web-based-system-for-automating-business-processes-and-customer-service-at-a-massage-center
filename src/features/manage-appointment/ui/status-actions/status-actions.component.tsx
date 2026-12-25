"use client";

import type { FC } from "react";
import type { AppointmentStatus } from "@/entities/appointment/client";
import { toggleLateArrivalAction, updateStatusAction } from "@/features/manage-appointment/api/manage-appointment.actions";
import { askConfirm } from "@/shared/ui";
import { statusQuestion } from "@/features/manage-appointment/ui/status-actions/status-question.util";
import { STATUS_TOASTS } from "@/features/manage-appointment/ui/status-actions/status-actions.constants";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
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
  const { pending, run } = useActionToast();

  async function change(next: AppointmentStatus) {
    const question = statusQuestion(next, canManage, startsAt);
    if (question && !(await askConfirm(question))) return;
    run(() => updateStatusAction({ id, status: next }), STATUS_TOASTS[next]);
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
          onChange={() => run(() => toggleLateArrivalAction({ id }), arrivedLate ? "The late mark is removed" : "Marked as late")}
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
    </div>
  );
};

export default StatusActionsComponent;
