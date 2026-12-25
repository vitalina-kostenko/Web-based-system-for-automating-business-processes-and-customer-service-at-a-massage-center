import { PERIODS, DEFAULT_DAYS } from "@/modules/admin-analytics/admin-analytics.constants";
import { parseIso, todayIso } from "@/shared/utils/calendar-grid.util";
import type { Filters } from "@/shared/utils/filters.util";

// constant
const DAY_MS = 86_400_000;
const MAX_DAYS = 731;

export function analyticsPeriod(filters: Filters, now = new Date()) {
  if (filters.period === "custom") {
    const today = todayIso(now);
    const last = parseIso(filters.to) && filters.to < today ? filters.to : today;
    const monthAgo = todayIso(new Date(now.getTime() - (DEFAULT_DAYS - 1) * DAY_MS));
    const first = parseIso(filters.from) ? filters.from : monthAgo < last ? monthAgo : last;
    const from = first <= last ? first : last;
    const days = Math.min(Math.round((Date.parse(last) - Date.parse(from)) / DAY_MS) + 1, MAX_DAYS);
    const end = last === today ? now : new Date(`${last}T23:59:59`);
    const start = new Date(`${last}T00:00:00`);
    start.setDate(start.getDate() - days + 1);

    return { start, end, days };
  }

  const days = PERIODS.some((period) => period.value === filters.period) ? Number(filters.period) : DEFAULT_DAYS;

  return { start: new Date(now.getTime() - days * DAY_MS), end: now, days };
}
