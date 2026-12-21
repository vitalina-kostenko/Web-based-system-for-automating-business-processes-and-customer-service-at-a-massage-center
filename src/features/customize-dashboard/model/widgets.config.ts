export type WidgetSize = "full" | "half";

export const CLIENT_WIDGETS: { id: string; title: string; size: WidgetSize }[] = [
  { id: "reminders", title: "Reminders", size: "full" },
  { id: "next-visit", title: "Next visit", size: "full" },
  { id: "after-care", title: "Aftercare tips", size: "full" },
  { id: "stats", title: "Metrics", size: "full" },
  { id: "appointments", title: "Upcoming bookings", size: "half" },
  { id: "loyalty", title: "Loyalty level", size: "half" },
  { id: "habits", title: "Habits and streak", size: "half" },
  { id: "wallet", title: "Wallet", size: "half" },
];

export const clientWidgetIds = CLIENT_WIDGETS.map((w) => w.id);
