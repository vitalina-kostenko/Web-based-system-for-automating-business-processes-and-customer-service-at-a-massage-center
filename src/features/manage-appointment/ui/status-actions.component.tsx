"use client";

import { useState, useTransition } from "react";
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
function StatusActionsComponent({ id, status, canManage, startsAt, arrivedLate, started = false }: IProps) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function change(next: AppointmentStatus) {
    if (next === "cancelled" && !canManage && startsAt && startsAt.getTime() - Date.now() < 24 * 3_600_000) {
      if (!window.confirm(t("До візиту менше 24 годин. Скасування знизить ваш рейтинг надійності. Скасувати?"))) return;
    }
    if (next === "no_show" && !window.confirm(t("Позначити неявку? Неоплачений візит буде списано з гаманця клієнта."))) return;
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
        {t("Запізнився")}</label>
    );
  }
  if (status === "cancelled" || status === "no_show") return null;
  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1">
        {canManage && status === "pending" && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("confirmed")}>
            {t("Підтвердити")}</button>
        )}
        {canManage && status === "confirmed" && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("completed")}>
            {t("Завершити")}</button>
        )}
        {canManage && status === "confirmed" && started && (
          <button className="btn-outline btn-sm" disabled={pending} onClick={() => change("no_show")}>
            {t("Не прийшов")}</button>
        )}
        <button className="btn-danger btn-sm" disabled={pending} onClick={() => change("cancelled")}>
          {t("Скасувати")}</button>
      </div>
      {error && <p className="text-xs text-danger">{t(error)}</p>}
    </div>
  );
}

export default StatusActionsComponent;
