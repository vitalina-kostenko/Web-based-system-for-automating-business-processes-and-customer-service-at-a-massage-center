// constant
export const APPOINTMENT_TITLES = { mine: "My bookings", all: "All bookings", master: "My sessions" } as const;

export const APPOINTMENT_PATHS = {
  mine: "/dashboard/appointments",
  all: "/dashboard/admin/appointments",
  master: "/dashboard/staff/appointments",
} as const;
