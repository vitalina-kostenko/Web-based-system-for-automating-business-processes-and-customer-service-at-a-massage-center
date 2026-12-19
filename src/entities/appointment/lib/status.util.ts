import type { Role } from "@/shared/config/roles.config";
import type { AppointmentStatus } from "../model/appointment.types";

// interface
// isOwner — клієнт, який створив запис; isMaster — працівник, до якого цей запис.
export type Actor = { role: Role; isOwner: boolean; isMaster?: boolean };

export const statusTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export function isEditable(status: AppointmentStatus) {
  return status === "pending" || status === "confirmed";
}

export function canChangeStatus(from: AppointmentStatus, to: AppointmentStatus, actor: Actor) {
  if (!statusTransitions[from].includes(to)) return false;
  if (actor.role === "admin") return true;
  if (actor.role === "staff" && actor.isMaster) return true;
  return actor.isOwner && to === "cancelled";
}
