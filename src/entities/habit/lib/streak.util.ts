export const TIME_ZONE = "Europe/Kyiv";

export function dayKey(date: Date, timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function shiftDay(key: string, days: number) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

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

export const MILESTONES = [
  { days: 7, amount: 50, title: "A week in a row" },
  { days: 30, amount: 300, title: "A month in a row" },
  { days: 100, amount: 1000, title: "100 days in a row" },
] as const;

export function newMilestones(streak: number, alreadyGiven: number[]) {
  return MILESTONES.filter((m) => streak >= m.days && !alreadyGiven.includes(m.days));
}

export function nextMilestone(streak: number) {
  return MILESTONES.find((m) => streak < m.days) ?? null;
}

export function lastDays(today: string, count: number) {
  return Array.from({ length: count }, (_, i) => shiftDay(today, i - count + 1));
}

export const HABIT_TEMPLATES = [
  { key: "yoga", title: "15 minutes of yoga", days: null },
  { key: "stretch_neck", title: "Neck and shoulder stretch", days: null },
  { key: "walk", title: "30-minute walk", days: null },
  { key: "meditation", title: "10 minutes of meditation", days: null },
  { key: "water", title: "Drink 2 L of water", days: null },
  { key: "posture", title: "Desk posture check", days: null },
  { key: "after_rest", title: "After massage: no strength training", days: 1 },
  { key: "after_water", title: "After massage: drink more water", days: 2 },
  { key: "after_warm", title: "After massage: stay warm, avoid drafts", days: 2 },
] as const;

export type HabitTemplate = (typeof HABIT_TEMPLATES)[number]["key"];
