"use client";

import { useTransition } from "react";
import type { AppointmentStatus } from "@/entities/appointment";
import { updateStatusAction } from "../api/manage-appointment.actions";

// interface
type StatusActionsProps = {
  id: string;
  status: AppointmentStatus;
  canManage: boolean;
};

// component
export function StatusActions({ id, status, canManage }: StatusActionsProps) {
  const [pending, startTransition] = useTransition();
  const change = (next: AppointmentStatus) => startTransition(() => updateStatusAction({ id, status: next }));

  if (status === "cancelled" || status === "completed") return null;
  // return
  return (
    <div className="flex gap-1">
      {canManage && status === "pending" && (
        <button className="btn-outline h-8 px-3" disabled={pending} onClick={() => change("confirmed")}>
          Підтвердити
        </button>
      )}
      {canManage && status === "confirmed" && (
        <button className="btn-outline h-8 px-3" disabled={pending} onClick={() => change("completed")}>
          Завершити
        </button>
      )}
      <button className="btn-danger h-8 px-3" disabled={pending} onClick={() => change("cancelled")}>
        Скасувати
      </button>
    </div>
  );
}
