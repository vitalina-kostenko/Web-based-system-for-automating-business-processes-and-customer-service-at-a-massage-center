// interface
interface IPeriod { masterId: string; fromDate: string; toDate: string }

export function isAwayOn<T extends IPeriod>(periods: T[], masterId: string, date: string): T | undefined {
  return periods.find((period) => period.masterId === masterId && period.fromDate <= date && date <= period.toDate);
}
