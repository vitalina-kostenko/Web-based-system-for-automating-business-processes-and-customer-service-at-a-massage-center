// interface
export type AppointmentTab = "upcoming" | "past" | "cancelled";

// constant
export const TABS: { id: AppointmentTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "cancelled", label: "Cancelled (plural)" },
];
