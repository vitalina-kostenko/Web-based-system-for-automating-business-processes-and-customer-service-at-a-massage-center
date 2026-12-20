// constant
export const APPOINTMENT_TITLES = { mine: "Мої записи", all: "Всі записи", master: "Мої сеанси" } as const;

export const APPOINTMENT_PATHS = {
  mine: "/dashboard/appointments",
  all: "/dashboard/admin/appointments",
  master: "/dashboard/staff/appointments",
} as const;
