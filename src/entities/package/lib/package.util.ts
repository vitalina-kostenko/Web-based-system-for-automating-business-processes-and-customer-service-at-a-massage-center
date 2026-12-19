// interface
export type PackageItemView = { serviceId: string; serviceName: string; quantity: number; unitPrice: number };

/** Скільки коштували б процедури окремо і скільки клієнт економить у пакеті. */
export function packageSavings(items: PackageItemView[], price: number) {
  const regular = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const saved = Math.max(0, regular - price);
  return { regular, saved, percent: regular ? Math.round((saved / regular) * 100) : 0 };
}

export function sessionsCount(items: Pick<PackageItemView, "quantity">[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}
