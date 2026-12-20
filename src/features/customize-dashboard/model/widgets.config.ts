export type WidgetSize = "full" | "half";

export const CLIENT_WIDGETS: { id: string; title: string; size: WidgetSize }[] = [
  { id: "reminders", title: "Нагадування", size: "full" },
  { id: "next-visit", title: "Наступний візит", size: "full" },
  { id: "after-care", title: "Поради після масажу", size: "full" },
  { id: "stats", title: "Показники", size: "full" },
  { id: "appointments", title: "Найближчі записи", size: "half" },
  { id: "loyalty", title: "Рівень лояльності", size: "half" },
  { id: "habits", title: "Звички й серія", size: "half" },
  { id: "wallet", title: "Гаманець", size: "half" },
];

export const clientWidgetIds = CLIENT_WIDGETS.map((w) => w.id);
