import type { Role } from "@/shared/constants/roles.constants";
import type { AppointmentStatus } from "@/entities/appointment/model/appointment.types";

// interface
export interface IActor { role: Role; isOwner: boolean; isMaster?: boolean }

export const STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export function isEditable(status: AppointmentStatus) {
  return status === "pending" || status === "confirmed";
}

export function canChangeStatus(from: AppointmentStatus, to: AppointmentStatus, actor: IActor) {
  if (!STATUS_TRANSITIONS[from].includes(to)) return false;
  if (actor.role === "admin") return true;
  if (actor.role === "staff" && actor.isMaster) return true;

  return actor.isOwner && to === "cancelled";
}
