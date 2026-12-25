// constant
export const APPOINTMENT_TITLES = { mine: "My bookings", all: "All bookings", master: "My sessions" } as const;

export const APPOINTMENT_PATHS = {
  mine: "/dashboard/appointments",
  all: "/dashboard/admin/appointments",
  master: "/dashboard/staff/appointments",
} as const;

export const APPOINTMENTS_STEP = 30;

export const TAB_STATUSES = {
  upcoming: ["pending", "confirmed"],
  past: ["completed", "no_show", "confirmed", "pending"],
  cancelled: [],
} as const;

export const PAYMENT_STATES = [
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Not paid yet" },
  { value: "refunded", label: "Refunded" },
];
