import type { AppointmentStatus } from "../model/appointment.types";

// interface
type PlannedVisit = { id: string; startsAt: Date; status: AppointmentStatus; serviceName: string };
export type VisitPlan = {
  /** Дата, коли варто прийти наступного разу (початок дня). */
  dueDate: Date;
  /** Скільки днів лишилось до неї; від'ємне число означає, що дату пропущено. */
  daysLeft: number;
  /** Найближчий уже створений запис, якщо він є. */
  upcoming?: PlannedVisit;
};
export type Reminder = {
  id: string;
  tone: "accent" | "info" | "warn";
  title: string;
  body: string;
  href?: string;
  action?: string;
};

const DAY = 86_400_000;

export function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY);
}

export function toDateKey(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

/**
 * Рекомендована дата наступного сеансу за частотою, яку клієнт обрав в онбордингу.
 * Є майбутній запис: рахуємо від нього (плануємо візит після нього).
 * Немає: рахуємо від останнього візиту, а якщо візитів ще не було, радимо записатися вже сьогодні.
 */
export function planNextVisit(visits: PlannedVisit[], frequencyDays: number, now = new Date()): VisitPlan {
  const active = visits.filter((visit) => visit.status !== "cancelled");
  const upcoming = active
    .filter((visit) => visit.startsAt > now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
  const last = active
    .filter((visit) => visit.startsAt <= now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];
  const base = upcoming?.startsAt ?? last?.startsAt;
  const dueDate = startOfDay(base ? addDays(base, frequencyDays) : now);
  return { dueDate, daysLeft: daysBetween(now, dueDate), upcoming };
}

function formatShort(date: Date) {
  return date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
}

function formatClock(date: Date) {
  return date.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
}

/** Нагадування для огляду клієнта. Рахуються під час показу, тож завжди актуальні. */
export function buildReminders(input: {
  visits: PlannedVisit[];
  preferences?: { frequencyDays: number; reminders: boolean } | null;
  now?: Date;
}): Reminder[] {
  const now = input.now ?? new Date();
  const reminders: Reminder[] = [];
  const prefs = input.preferences;

  if (!prefs) {
    reminders.push({
      id: "onboarding",
      tone: "accent",
      title: "Підберемо масаж за хвилину",
      body: "Дайте відповідь на 5 коротких питань, і ми порадимо послуги та нагадаємо про наступний сеанс.",
      href: "/dashboard/onboarding",
      action: "Пройти опитування",
    });
  }

  const plan = planNextVisit(input.visits, prefs?.frequencyDays ?? 30, now);
  const soon = plan.upcoming;
  if (soon) {
    const days = daysBetween(now, soon.startsAt);
    if (days <= 1) {
      reminders.push({
        id: `upcoming-${soon.id}`,
        tone: "info",
        title: `${days === 0 ? "Сьогодні" : "Завтра"} о ${formatClock(soon.startsAt)}: ${soon.serviceName}`,
        body:
          soon.status === "pending"
            ? "Запис ще чекає підтвердження майстра."
            : "Додайте візит у календар телефону, щоб отримати сповіщення.",
        href: `/api/appointments/${soon.id}/ics`,
        action: "Додати в календар",
      });
    }
  }

  if (prefs?.reminders && !soon && plan.daysLeft <= 3) {
    const overdue = plan.daysLeft < 0;
    reminders.push({
      id: "next-visit",
      tone: overdue ? "warn" : "accent",
      title: overdue ? "Ви пропустили рекомендований сеанс" : "Час записатися на наступний сеанс",
      body: overdue
        ? `Рекомендована дата була ${formatShort(plan.dueDate)}. Регулярність дає кращий ефект.`
        : plan.daysLeft === 0
          ? "За вашим графіком наступний візит варто запланувати на сьогодні."
          : `За вашим графіком наступний візит ${formatShort(plan.dueDate)}.`,
      href: `/dashboard/book?date=${toDateKey(overdue ? startOfDay(now) : plan.dueDate)}`,
      action: "Записатись",
    });
  }
  return reminders;
}

/** Тижні місяця для календаря, тиждень починається з понеділка. */
export function monthWeeks(year: number, month: number) {
  const first = new Date(year, month, 1);
  const shift = (first.getDay() + 6) % 7;
  const start = addDays(first, -shift);
  const weeks: { date: Date; inMonth: boolean }[][] = [];
  for (let w = 0; w < 6; w++) {
    const week = Array.from({ length: 7 }, (_, d) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
      return { date, inMonth: date.getMonth() === month };
    });
    if (w > 3 && !week.some((day) => day.inMonth)) break;
    weeks.push(week);
  }
  return weeks;
}
