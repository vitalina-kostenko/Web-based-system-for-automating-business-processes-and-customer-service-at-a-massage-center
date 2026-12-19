import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { db, habitCheckins, habitRewards, habits, walletTransactions } from "../src/shared/lib/db";
import { createHabit, dayKey, getHabitBoard, givenMilestones, shiftDay } from "../src/entities/habit";
import { getBalance } from "../src/entities/wallet";

const userId = `h-${randomUUID().slice(0, 8)}`;
after(async () => {
  await db.delete(habits).where(eq(habits.userId, userId));
  await db.delete(habitRewards).where(eq(habitRewards.userId, userId));
  await db.delete(walletTransactions).where(eq(walletTransactions.userId, userId));
});

test("дошка звичок: серія по днях з кількох звичок і тимчасова звичка зникає після кінця", async () => {
  const today = dayKey(new Date());
  const yoga = await createHabit({ userId, title: "Йога" });
  const neck = await createHabit({ userId, title: "Шия" });
  const old = await createHabit({ userId, title: "Після масажу", endDate: shiftDay(today, -1) });
  await db.insert(habitCheckins).values([
    { habitId: yoga, userId, date: shiftDay(today, -2) },
    { habitId: neck, userId, date: shiftDay(today, -1) },
    { habitId: yoga, userId, date: today },
  ]);
  const board = await getHabitBoard(userId);
  assert.equal(board.streak, 3);
  assert.equal(board.doneToday, true);
  assert.deepEqual(board.habits.map((h) => h.id).sort(), [yoga, neck].sort());
  assert.ok(!board.habits.some((h) => h.id === old));
  assert.equal(board.habits.find((h) => h.id === yoga)?.strip.at(-1)?.done, true);
});

test("нагорода за віху: унікальна на користувача навіть при паралельних спробах", async () => {
  const attempts = await Promise.all(
    Array.from({ length: 5 }, () =>
      db.insert(habitRewards).values({ userId, milestone: 7, amount: 50 }).onConflictDoNothing().returning({ m: habitRewards.milestone }),
    ),
  );
  assert.equal(attempts.filter((r) => r.length).length, 1);
  assert.deepEqual(await givenMilestones(userId), [7]);
  assert.equal(await getBalance(userId), 0);
});
