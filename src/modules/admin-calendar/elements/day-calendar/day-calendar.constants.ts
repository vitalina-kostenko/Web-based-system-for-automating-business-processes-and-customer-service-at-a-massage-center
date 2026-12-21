import { type IAppointmentView } from "@/entities/appointment";

// constant
export const START_MIN = 8 * 60;

// constant
export const END_MIN = 21 * 60;

// constant
export const HOUR_PX = 64;

// constant
export const TONES: Record<IAppointmentView["status"], string> = {
  pending: "border-warn bg-warn/15",
  confirmed: "border-brand bg-brand/15",
  completed: "border-border bg-soft",
  cancelled: "hidden",
  no_show: "border-danger bg-danger/10",
};
