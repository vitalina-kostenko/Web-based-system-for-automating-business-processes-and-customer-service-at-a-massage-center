import type { AppointmentStatus } from "@/entities/appointment/client";

// constant
export const STATUS_TOASTS: Record<AppointmentStatus, string> = {
  pending: "Booking updated",
  confirmed: "Booking confirmed",
  completed: "Visit completed",
  cancelled: "Booking cancelled",
  no_show: "No-show recorded",
};
