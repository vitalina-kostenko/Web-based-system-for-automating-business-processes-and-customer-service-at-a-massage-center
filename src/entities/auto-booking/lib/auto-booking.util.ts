import { dayKey, shiftDay } from "@/entities/habit/client";

export const MIN_EVERY_DAYS = 1;
export const MAX_EVERY_DAYS = 60;
export const BOOK_HORIZON_DAYS = 7;
export const TIME_TOLERANCE_MIN = 60;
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

export function initialNextDate(lastVisit: Date | null, everyDays: number, now = new Date()) {
  const tomorrow = shiftDay(dayKey(now), 1);
  if (!lastVisit) return tomorrow;
  const due = shiftDay(dayKey(lastVisit), everyDays);

  return due > tomorrow ? due : tomorrow;
}

export function nextAfterBooking(bookedDate: string, everyDays: number) {
  return shiftDay(bookedDate, everyDays);
}

export function bookingWindow(nextDate: string, now = new Date()) {
  const today = dayKey(now);
  const effective = nextDate < today ? shiftDay(today, 1) : nextDate;

  return { effective, due: effective <= shiftDay(today, BOOK_HORIZON_DAYS) };
}

export function candidateDates(effective: string) {
  return Array.from({ length: SEARCH_DAYS }, (_, i) => shiftDay(effective, i));
}

export function describeSchedule(everyDays: number, time: string) {
  if (everyDays === 1) return `every day at ${time}`;
  const last = everyDays % 10;
  const teen = everyDays % 100 >= 11 && everyDays % 100 <= 14;
  if (!teen && last === 1) return `every ${everyDays} days at ${time} (one)`;
  if (!teen && last >= 2 && last <= 4) return `every ${everyDays} days at ${time} (few)`;

  return `every ${everyDays} days at ${time}`;
}
