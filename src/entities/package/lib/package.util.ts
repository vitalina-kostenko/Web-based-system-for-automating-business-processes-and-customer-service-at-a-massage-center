// interface
export type PackageItemView = { serviceId: string; serviceName: string; quantity: number; unitPrice: number };

export function packageSavings(items: PackageItemView[], price: number) {
  const regular = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const saved = Math.max(0, regular - price);
  return { regular, saved, percent: regular ? Math.round((saved / regular) * 100) : 0 };
}

export function sessionsCount(items: Pick<PackageItemView, "quantity">[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

// Refund for a cancelled package: the price paid, pro rata to the regular price of the sessions that are still unused.
export function packageRefund(price: number, credits: { total: number; used: number; unitPrice: number }[]) {
  const whole = credits.reduce((sum, c) => sum + c.total * c.unitPrice, 0);
  const left = credits.reduce((sum, c) => sum + Math.max(0, c.total - c.used) * c.unitPrice, 0);
  if (!whole || !left) return 0;
  return Math.min(price, Math.round((price * left) / whole));
}
