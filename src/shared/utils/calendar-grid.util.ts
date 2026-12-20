// interface
export type DayCell = { iso: string; day: number; inMonth: boolean };

// utils
export const pad = (value: number) => String(value).padStart(2, "0");
export const toIso = (year: number, monthIndex: number, day: number) => `${year}-${pad(monthIndex + 1)}-${pad(day)}`;

export function parseIso(value: string | undefined | null) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? { year, monthIndex: month - 1, day } : null;
}

export function todayIso(now = new Date()) {
  return toIso(now.getFullYear(), now.getMonth(), now.getDate());
}

export function shiftMonth(year: number, monthIndex: number, delta: number) {
  const total = year * 12 + monthIndex + delta;
  return { year: Math.floor(total / 12), monthIndex: ((total % 12) + 12) % 12 };
}

/** Six weeks of cells for a month, weeks start on Monday. */
export function monthGrid(year: number, monthIndex: number): DayCell[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const cells: DayCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(Date.UTC(year, monthIndex, 1 - offset + index));
    cells.push({ iso: toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()), day: date.getUTCDate(), inMonth: date.getUTCMonth() === monthIndex });
  }
  return cells;
}

export function isDisabledDay(iso: string, min?: string, max?: string) {
  return Boolean((min && iso < min) || (max && iso > max));
}
