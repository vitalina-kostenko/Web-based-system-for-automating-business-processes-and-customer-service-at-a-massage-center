// Серії днів і нагороди за звички. Дати — рядки YYYY-MM-DD за київським часом.

export const TIME_ZONE = "Europe/Kyiv";

/** Дата YYYY-MM-DD у київському часовому поясі (сервер Vercel працює в UTC). */
export function dayKey(date: Date, timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function shiftDay(key: string, days: number) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Поточна серія: дні поспіль з відміткою, що закінчуються сьогодні.
 * Якщо сьогодні ще не відмічено, серія не обривається, поки не минув день: рахуємо від учора.
 */
export function currentStreak(dates: Iterable<string>, today: string) {
  const set = new Set(dates);
  let cursor = set.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (set.has(cursor)) {
    count += 1;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

export function bestStreak(dates: Iterable<string>) {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let previous = "";
  for (const date of sorted) {
    run = previous && shiftDay(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

/** Віхи серії й бонус на гаманець. */
export const milestones = [
  { days: 7, amount: 50, title: "Тиждень поспіль" },
  { days: 30, amount: 300, title: "Місяць поспіль" },
  { days: 100, amount: 1000, title: "100 днів поспіль" },
] as const;

/** Які віхи щойно досягнуто й ще не видано. */
export function newMilestones(streak: number, alreadyGiven: number[]) {
  return milestones.filter((m) => streak >= m.days && !alreadyGiven.includes(m.days));
}

export function nextMilestone(streak: number) {
  return milestones.find((m) => streak < m.days) ?? null;
}

/** Останні N днів (від старшого до сьогодні) для смужки відміток. */
export function lastDays(today: string, count: number) {
  return Array.from({ length: count }, (_, i) => shiftDay(today, i - count + 1));
}

// Готові звички: щоденні та тимчасові правила після масажу.
export const habitTemplates = [
  { key: "yoga", title: "Йога 15 хвилин", days: null },
  { key: "stretch_neck", title: "Розтяжка шиї й плечей", days: null },
  { key: "walk", title: "Прогулянка 30 хвилин", days: null },
  { key: "meditation", title: "Медитація 10 хвилин", days: null },
  { key: "water", title: "Випити 2 л води", days: null },
  { key: "posture", title: "Перевірка постави за столом", days: null },
  { key: "after_rest", title: "Після масажу: без силових тренувань", days: 1 },
  { key: "after_water", title: "Після масажу: більше води", days: 2 },
  { key: "after_warm", title: "Після масажу: тепло, без протягів", days: 2 },
] as const;
export type HabitTemplate = (typeof habitTemplates)[number]["key"];
