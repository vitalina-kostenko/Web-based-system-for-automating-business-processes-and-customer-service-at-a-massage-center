export type WidgetSize = "full" | "half";

/** Віджети огляду клієнта: id, назва в редакторі й ширина. Порядок за замовчуванням. */
export const clientWidgets: { id: string; title: string; size: WidgetSize }[] = [
  { id: "reminders", title: "Нагадування", size: "full" },
  { id: "next-visit", title: "Наступний візит", size: "full" },
  { id: "stats", title: "Показники", size: "full" },
  { id: "appointments", title: "Найближчі записи", size: "half" },
  { id: "loyalty", title: "Рівень лояльності", size: "half" },
  { id: "habits", title: "Звички й серія", size: "half" },
  { id: "wallet", title: "Гаманець", size: "half" },
];

export const clientWidgetIds = clientWidgets.map((w) => w.id);
