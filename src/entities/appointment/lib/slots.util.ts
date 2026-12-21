import { SITE_CONFIG } from "@/shared/constants/site.constants";
import type { WorkWindow } from "@/entities/master";

// interface
export interface IBusyInterval { start: Date; end: Date }

interface ISlotParams {
  date: string;
  durationMin: number;
  busy: IBusyInterval[];
  window?: WorkWindow;
  now?: Date;
}

export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && bStart < aEnd;
}

export function getFreeSlots({ date, durationMin, busy, window, now = new Date() }: ISlotParams): Date[] {
  if (window === null) return [];
  const { start, end, stepMin } = SITE_CONFIG.workHours;
  const openMin = window?.startMin ?? start * 60;
  const closeMin = window?.endMin ?? end * 60;
  const dayStart = new Date(`${date}T00:00:00`);
  const dayEnd = new Date(dayStart.getTime());
  dayEnd.setHours(0, closeMin, 0, 0);
  const slots: Date[] = [];

  for (let minutes = openMin; minutes < closeMin; minutes += stepMin) {
    const slotStart = new Date(dayStart.getTime());
    slotStart.setHours(0, minutes, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + durationMin * 60_000);
    if (slotEnd > dayEnd || slotStart <= now) continue;
    if (busy.some((b) => overlaps(slotStart, slotEnd, b.start, b.end))) continue;
    slots.push(slotStart);
  }

  return slots;
}
