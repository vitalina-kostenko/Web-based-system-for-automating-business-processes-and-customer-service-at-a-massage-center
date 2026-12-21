export interface ILayout { order: string[]; hidden: string[] }

export function normalizeLayout(saved: Partial<ILayout> | null | undefined, available: string[]): ILayout {
  const known = new Set(available);
  const order: string[] = [];
  for (const id of saved?.order ?? []) if (known.has(id) && !order.includes(id)) order.push(id);
  for (const id of available) if (!order.includes(id)) order.push(id);
  const hidden = [...new Set(saved?.hidden ?? [])].filter((id) => known.has(id));

  return { order, hidden };
}

export function sanitizeLayout(input: unknown, available: string[]): ILayout | null {
  if (!input || typeof input !== "object") return null;
  const { order, hidden } = input as Partial<ILayout>;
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

export function toggleHidden(layout: ILayout, id: string): ILayout {
  const hidden = layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id];

  return { order: layout.order, hidden };
}

export function visibleOrder(layout: ILayout) {
  return layout.order.filter((id) => !layout.hidden.includes(id));
}
