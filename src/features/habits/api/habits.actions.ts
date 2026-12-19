"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, habitCheckins, habitRewards, habits } from "@/shared/lib/db";
import { requireUser } from "@/shared/lib/auth/session.service";
import {
  archiveHabit,
  createHabit,
  currentStreak,
  dayKey,
  givenMilestones,
  habitTemplates,
  listHabits,
  MAX_ACTIVE_HABITS,
  newMilestones,
  shiftDay,
  userCheckinDates,
} from "@/entities/habit";
import { notify } from "@/entities/notification";
import { addEntry, lockWallet } from "@/entities/wallet";
import { limitMessage, rateLimit } from "@/shared/lib/rate-limit/rate-limit.service";

type Result = { ok: true; reward?: { days: number; amount: number } } | { ok: false; error: string };

const addSchema = z.union([
  z.object({ template: z.enum(habitTemplates.map((t) => t.key) as [string, ...string[]]) }),
  z.object({ title: z.string().trim().min(2).max(80) }),
]);

export async function addHabitAction(input: z.infer<typeof addSchema>): Promise<Result> {
  const user = await requireUser();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Назва від 2 до 80 символів" };
  const active = await listHabits(user.id);
  if (active.length >= MAX_ACTIVE_HABITS) return { ok: false, error: `Не більше ${MAX_ACTIVE_HABITS} звичок одночасно` };
  const today = dayKey(new Date());
  if ("template" in parsed.data) {
    const template = habitTemplates.find((t) => t.key === (parsed.data as { template: string }).template)!;
    if (active.some((h) => h.template === template.key)) return { ok: false, error: "Ця звичка вже є" };
    await createHabit({ userId: user.id, title: template.title, template: template.key, endDate: template.days ? shiftDay(today, template.days - 1) : null });
  } else {
    await createHabit({ userId: user.id, title: parsed.data.title });
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function removeHabitAction(input: { habitId: string }): Promise<Result> {
  const user = await requireUser();
  await archiveHabit(user.id, input.habitId);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/**
 * Відмітка «зроблено сьогодні» (лише за сьогодні: заднім числом відмітити не можна).
 * Повторне натискання знімає відмітку. Нагорода за серію видається один раз на віху.
 */
export async function toggleCheckinAction(input: { habitId: string }): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`habit:${user.id}`, 60, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const [habit] = await db.select().from(habits).where(and(eq(habits.id, input.habitId), eq(habits.userId, user.id), eq(habits.active, true)));
  if (!habit) return { ok: false, error: "Звичку не знайдено" };
  const today = dayKey(new Date());
  if (habit.endDate && habit.endDate < today) return { ok: false, error: "Ця звичка вже завершилась" };

  const result = await db.transaction(async (tx): Promise<Result> => {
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
      await addEntry(tx, { userId: user.id, amount: milestone.amount, kind: "bonus", description: `Нагорода: ${milestone.title}` });
      reward = { days: milestone.days, amount: milestone.amount };
    }
    return { ok: true, reward };
  });
  if (result.ok && result.reward) {
    await notify(user.id, `Нагорода: ${result.reward.days} днів поспіль!`, `На гаманець зараховано ${result.reward.amount} ₴. Так тримати!`);
  }
  revalidatePath("/dashboard", "layout");
  return result;
}
