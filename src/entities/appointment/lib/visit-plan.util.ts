import type { AppointmentStatus } from "@/entities/appointment/model/appointment.types";

// interface
interface IPlannedVisit { id: string; startsAt: Date; status: AppointmentStatus; serviceName: string }

export interface IVisitPlan {
  dueDate: Date;
  daysLeft: number;
  upcoming?: IPlannedVisit;
}

export interface IReminder {
  id: string;
  tone: "accent" | "info" | "warn";
  title: string;
  body: string;
  href?: string;
  action?: string;
}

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

export function planNextVisit(visits: IPlannedVisit[], frequencyDays: number, now = new Date()): IVisitPlan {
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

export function buildReminders(input: {
  visits: IPlannedVisit[];
  preferences?: { frequencyDays: number; reminders: boolean } | null;
  now?: Date;
}): IReminder[] {
  const now = input.now ?? new Date();
  const reminders: IReminder[] = [];
  const prefs = input.preferences;

  if (!prefs) {
    reminders.push({
      id: "onboarding",
      tone: "accent",
      title: "We will find your massage in a minute",
      body: "Answer 5 short questions and we will recommend treatments and remind you about your next session.",
      href: "/dashboard/onboarding",
      action: "Take the quiz",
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
        title: `${days === 0 ? "Today" : "Tomorrow"} at ${formatClock(soon.startsAt)}: ${soon.serviceName}`,
        body:
          soon.status === "pending"
            ? "The booking is still waiting for the master's confirmation."
            : "Add the visit to your phone calendar to get a reminder.",
        href: `/api/appointments/${soon.id}/ics`,
        action: "Add to calendar",
      });
    }
  }

  if (prefs?.reminders && !soon && plan.daysLeft <= 3) {
    const overdue = plan.daysLeft < 0;

    reminders.push({
      id: "next-visit",
      tone: overdue ? "warn" : "accent",
      title: overdue ? "You missed the recommended session" : "Time to book your next session",
      body: overdue
        ? `The recommended date was ${formatShort(plan.dueDate)}. Regular sessions work better.`
        : plan.daysLeft === 0
          ? "Based on your schedule, your next visit should be planned for today."
          : `Based on your schedule, your next visit is ${formatShort(plan.dueDate)}.`,
      href: `/dashboard/book?date=${toDateKey(overdue ? startOfDay(now) : plan.dueDate)}`,
      action: "Book now",
    });
  }

  return reminders;
}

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
