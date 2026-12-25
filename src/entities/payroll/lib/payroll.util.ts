import { applyDiscount } from "@/entities/loyalty";
import { todayIso } from "@/shared/utils/calendar-grid.util";

// interface
export interface IRate { masterId: string; fromMonth: string; percent: number }
export interface IPaidVisit { masterId: string; masterName: string; startsAt: Date; price: number; fullPrice: number }
export interface IPriceParts { price: number; discountPercent: number; promoDiscount: number; servicePrice: number }
export interface IPayrollRow { masterId: string; name: string; visits: number; revenue: number; base: number; pay: number }

export const monthKey = (date: Date) => todayIso(date).slice(0, 7);

export function fullPrice({ price, discountPercent, promoDiscount, servicePrice }: IPriceParts) {
  const beforePromo = price + promoDiscount;
  if (beforePromo === 0 || discountPercent >= 100 || applyDiscount(servicePrice, discountPercent) === beforePromo) return servicePrice;

  return Math.round(beforePromo / (1 - discountPercent / 100));
}

export function rateFor(rates: IRate[], masterId: string, month: string): number | null {
  const known = rates.filter((rate) => rate.masterId === masterId && rate.fromMonth <= month);
  if (!known.length) return null;

  return known.reduce((latest, rate) => (rate.fromMonth > latest.fromMonth ? rate : latest)).percent;
}

export function buildPayroll(visits: IPaidVisit[], rates: IRate[]): IPayrollRow[] {
  const rows = new Map<string, IPayrollRow & { shares: number }>();

  for (const visit of visits) {
    const row = rows.get(visit.masterId) ?? { masterId: visit.masterId, name: visit.masterName, visits: 0, revenue: 0, base: 0, pay: 0, shares: 0 };
    row.visits += 1;
    row.revenue += visit.price;
    row.base += visit.fullPrice;
    row.shares += visit.fullPrice * (rateFor(rates, visit.masterId, monthKey(visit.startsAt)) ?? 0);
    rows.set(visit.masterId, row);
  }

  return [...rows.values()]
    .map(({ shares, ...row }) => ({ ...row, pay: Math.round(shares / 100) }))
    .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
}
