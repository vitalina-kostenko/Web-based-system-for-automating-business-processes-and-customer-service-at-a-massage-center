import type { Role } from "@/shared/config/roles.config";
import type { AppointmentStatus } from "../model/appointment.types";

// interface
export type Actor = { role: Role; isOwner: boolean };

export const statusTransitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function isEditable(status: AppointmentStatus) {
  return status === "pending" || status === "confirmed";
}

export function canChangeStatus(from: AppointmentStatus, to: AppointmentStatus, actor: Actor) {
  if (!statusTransitions[from].includes(to)) return false;
  if (actor.role === "admin") return true;
  return actor.isOwner && to === "cancelled";
}
