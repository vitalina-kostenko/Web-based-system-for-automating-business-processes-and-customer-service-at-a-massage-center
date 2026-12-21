"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, habitCheckins, habitRewards, habits } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import {
  archiveHabit,
  createHabit,
  currentStreak,
  dayKey,
  givenMilestones,
  HABIT_TEMPLATES,
  listHabits,
  MAX_ACTIVE_HABITS,
  newMilestones,
  shiftDay,
  userCheckinDates,
} from "@/entities/habit";
import { notify } from "@/entities/notification";
import { addEntry, lockWallet } from "@/entities/wallet";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

// interface
type HabitsResult = ActionResult<{ reward?: { days: number; amount: number } }>;

const addSchema = z.union([
  z.object({ template: z.enum(HABIT_TEMPLATES.map((t) => t.key) as [string, ...string[]]) }),
  z.object({ title: z.string().trim().min(2).max(80) }),
]);

export async function addHabitAction(input: z.infer<typeof addSchema>): Promise<HabitsResult> {
  const user = await requireUser();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "The name must be 2 to 80 characters" };
  const active = await listHabits(user.id);
  if (active.length >= MAX_ACTIVE_HABITS) return { ok: false, error: `No more than ${MAX_ACTIVE_HABITS} habits at a time` };
  const today = dayKey(new Date());

  if ("template" in parsed.data) {
    const template = HABIT_TEMPLATES.find((t) => t.key === (parsed.data as { template: string }).template)!;
    if (active.some((h) => h.template === template.key)) return { ok: false, error: "You already have this habit" };
    await createHabit({ userId: user.id, title: template.title, template: template.key, endDate: template.days ? shiftDay(today, template.days - 1) : null });
  } else {
    await createHabit({ userId: user.id, title: parsed.data.title });
  }

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}

export async function removeHabitAction(input: { habitId: string }): Promise<HabitsResult> {
  const user = await requireUser();
  await archiveHabit(user.id, input.habitId);
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}

export async function toggleCheckinAction(input: { habitId: string }): Promise<HabitsResult> {
  const user = await requireUser();
  const limit = await rateLimit(`habit:${user.id}`, 60, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const [habit] = await db.select().from(habits).where(and(eq(habits.id, input.habitId), eq(habits.userId, user.id), eq(habits.active, true)));
  if (!habit) return { ok: false, error: "Habit not found" };
  const today = dayKey(new Date());
  if (habit.endDate && habit.endDate < today) return { ok: false, error: "This habit is already finished" };

  const result = await db.transaction(async (tx): Promise<HabitsResult> => {
    await lockWallet(tx, user.id);

    const removed = await tx
      .delete(habitCheckins)
      .where(and(eq(habitCheckins.habitId, habit.id), eq(habitCheckins.date, today)))
      .returning({ date: habitCheckins.date });

    if (removed.length) return { ok: true };
    await tx.insert(habitCheckins).values({ habitId: habit.id, userId: user.id, date: today });
    const streak = currentStreak(await userCheckinDates(user.id, tx), today);
    const due = newMilestones(streak, await givenMilestones(user.id, tx));
    let reward: { days: number; amount: number } | undefined;

    for (const milestone of due) {
      const [given] = await tx
        .insert(habitRewards)
        .values({ userId: user.id, milestone: milestone.days, amount: milestone.amount })
        .onConflictDoNothing()
        .returning({ milestone: habitRewards.milestone });

      if (!given) continue;
      await addEntry(tx, { userId: user.id, amount: milestone.amount, kind: "bonus", description: `Reward: ${milestone.title}` });
      reward = { days: milestone.days, amount: milestone.amount };
    }

    return { ok: true, reward };
  });

  if (result.ok && result.reward) {
    await notify(user.id, `Reward: ${result.reward.days} days in a row!`, `${result.reward.amount} ₴ has been added to your wallet. Keep it up!`);
  }

  revalidatePath("/dashboard", "layout");

  return result;
}
