export type Layout = { order: string[]; hidden: string[] };

/**
 * Зводить збережене розташування до поточного набору віджетів: невідомі id відкидаються,
 * нові віджети (яких користувач ще не бачив) додаються в кінець за замовчуванням видимими.
 */
export function normalizeLayout(saved: Partial<Layout> | null | undefined, available: string[]): Layout {
  const known = new Set(available);
  const order: string[] = [];
  for (const id of saved?.order ?? []) if (known.has(id) && !order.includes(id)) order.push(id);
  for (const id of available) if (!order.includes(id)) order.push(id);
  const hidden = [...new Set(saved?.hidden ?? [])].filter((id) => known.has(id));
  return { order, hidden };
}

/** Перевірка вхідних даних із клієнта: лише рядки відомих id, без дублікатів. */
export function sanitizeLayout(input: unknown, available: string[]): Layout | null {
  if (!input || typeof input !== "object") return null;
  const { order, hidden } = input as Partial<Layout>;
  if (!Array.isArray(order) || !Array.isArray(hidden)) return null;
  if (![...order, ...hidden].every((x) => typeof x === "string")) return null;
  if (order.length > 50 || hidden.length > 50) return null;
  const known = new Set(available);
  if (![...order, ...hidden].every((x) => known.has(x))) return null;
  return normalizeLayout({ order, hidden }, available);
}

export function moveItem(order: string[], id: string, to: number) {
  const from = order.indexOf(id);
  if (from === -1) return order;
  const next = order.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
}

export function toggleHidden(layout: Layout, id: string): Layout {
  const hidden = layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id];
  return { order: layout.order, hidden };
}

export function visibleOrder(layout: Layout) {
  return layout.order.filter((id) => !layout.hidden.includes(id));
}
