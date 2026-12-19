import { randomUUID } from "node:crypto";
import { and, asc, eq, gte } from "drizzle-orm";
import { db, habitCheckins, habitRewards, habits, type DbExecutor } from "@/shared/lib/db";
import { bestStreak, currentStreak, dayKey, lastDays, nextMilestone, shiftDay } from "../lib/streak.util";

export const MAX_ACTIVE_HABITS = 8;

export async function listHabits(userId: string) {
  return db.select().from(habits).where(and(eq(habits.userId, userId), eq(habits.active, true))).orderBy(asc(habits.createdAt));
}

export async function createHabit(input: { userId: string; title: string; template?: string | null; endDate?: string | null }) {
  const id = randomUUID();
  await db.insert(habits).values({ id, ...input });
  return id;
}

export async function archiveHabit(userId: string, habitId: string) {
  await db.update(habits).set({ active: false }).where(and(eq(habits.id, habitId), eq(habits.userId, userId)));
}

export async function userCheckinDates(userId: string, executor: DbExecutor = db) {
  const rows = await executor.select({ date: habitCheckins.date }).from(habitCheckins).where(eq(habitCheckins.userId, userId));
  return [...new Set(rows.map((r) => r.date))];
}

export async function givenMilestones(userId: string, executor: DbExecutor = db) {
  const rows = await executor.select({ milestone: habitRewards.milestone }).from(habitRewards).where(eq(habitRewards.userId, userId));
  return rows.map((r) => r.milestone);
}

/** Усе для сторінки звичок: серії загальна й по кожній звичці, 14 днів відміток, наступна нагорода. */
export async function getHabitBoard(userId: string, now = new Date()) {
  const today = dayKey(now);
  const since = shiftDay(today, -120);
  const [list, checkins, rewards] = await Promise.all([
    listHabits(userId),
    db.select().from(habitCheckins).where(and(eq(habitCheckins.userId, userId), gte(habitCheckins.date, since))),
    givenMilestones(userId),
  ]);
  const allDates = [...new Set(checkins.map((c) => c.date))];
  const streak = currentStreak(allDates, today);
  const days = lastDays(today, 14);
  return {
    today,
    streak,
    best: bestStreak(allDates),
    doneToday: allDates.includes(today),
    next: nextMilestone(streak),
    rewards,
    monthDates: allDates,
    habits: list
      .filter((h) => !h.endDate || h.endDate >= today)
      .map((h) => {
        const dates = checkins.filter((c) => c.habitId === h.id).map((c) => c.date);
        return { ...h, streak: currentStreak(dates, today), doneToday: dates.includes(today), strip: days.map((d) => ({ date: d, done: dates.includes(d) })) };
      }),
  };
}
