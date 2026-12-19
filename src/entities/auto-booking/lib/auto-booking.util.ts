import { dayKey, shiftDay } from "@/entities/habit/client";

export const MIN_EVERY_DAYS = 1;
export const MAX_EVERY_DAYS = 60;
/** Скільки днів уперед автозапис бронює візит. */
export const BOOK_HORIZON_DAYS = 7;
/** Якщо бажаний час зайнятий, шукаємо найближчий у межах цієї різниці. */
export const TIME_TOLERANCE_MIN = 60;
/** Скільки днів поспіль шукаємо вільне вікно від запланованої дати. */
export const SEARCH_DAYS = 3;

export function parseTimeOfDay(value: string): { hours: number; minutes: number } | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

export function normalizeTime(value: string) {
  const parsed = parseTimeOfDay(value);
  return parsed ? `${String(parsed.hours).padStart(2, "0")}:${String(parsed.minutes).padStart(2, "0")}` : null;
}

export function isValidEvery(days: number) {
  return Number.isInteger(days) && days >= MIN_EVERY_DAYS && days <= MAX_EVERY_DAYS;
}

/** Найближчий до бажаного часу слот у межах допуску (при рівній відстані — раніший). */
export function pickSlot(slots: Date[], desired: string, tolerance = TIME_TOLERANCE_MIN): Date | null {
  const target = parseTimeOfDay(desired);
  if (!target || !slots.length) return null;
  const desiredMin = target.hours * 60 + target.minutes;
  let best: { slot: Date; diff: number } | null = null;
  for (const slot of [...slots].sort((a, b) => a.getTime() - b.getTime())) {
    const diff = Math.abs(slot.getHours() * 60 + slot.getMinutes() - desiredMin);
    if (diff <= tolerance && (!best || diff < best.diff)) best = { slot, diff };
  }
  return best?.slot ?? null;
}

/** Перша дата автозапису: через N днів після останнього візиту, але не раніше за завтра. */
export function initialNextDate(lastVisit: Date | null, everyDays: number, now = new Date()) {
  const tomorrow = shiftDay(dayKey(now), 1);
  if (!lastVisit) return tomorrow;
  const due = shiftDay(dayKey(lastVisit), everyDays);
  return due > tomorrow ? due : tomorrow;
}

/** Після успішного запису наступний рахуємо від дати цього запису. */
export function nextAfterBooking(bookedDate: string, everyDays: number) {
  return shiftDay(bookedDate, everyDays);
}

/** Пора бронювати, коли дата візиту вже входить у горизонт. Прострочену дату зсуваємо на завтра. */
export function bookingWindow(nextDate: string, now = new Date()) {
  const today = dayKey(now);
  const effective = nextDate < today ? shiftDay(today, 1) : nextDate;
  return { effective, due: effective <= shiftDay(today, BOOK_HORIZON_DAYS) };
}

/** Дати, у які пробуємо знайти вікно: запланована і кілька наступних. */
export function candidateDates(effective: string) {
  return Array.from({ length: SEARCH_DAYS }, (_, i) => shiftDay(effective, i));
}

export function describeSchedule(everyDays: number, time: string) {
  const last = everyDays % 10;
  const teen = everyDays % 100 >= 11 && everyDays % 100 <= 14;
  const word = everyDays === 1 ? "щодня" : `кожні ${everyDays} ${teen ? "днів" : last === 1 ? "день" : last >= 2 && last <= 4 ? "дні" : "днів"}`;
  return `${word} о ${time}`;
}
