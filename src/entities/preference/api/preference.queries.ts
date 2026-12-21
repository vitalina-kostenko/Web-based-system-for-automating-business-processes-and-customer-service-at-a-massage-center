import { eq } from "drizzle-orm";
import { clientPreferences, db } from "@/shared/models";
import type { Intensity, TimeOfDay, WellnessGoal } from "@/shared/constants/wellness.constants";

// interface
export interface IClientPreferences {
  goals: WellnessGoal[];
  intensity: Intensity;
  frequencyDays: number;
  timeOfDay: TimeOfDay;
  reminders: boolean;
}

export async function getPreferences(userId: string): Promise<IClientPreferences | null> {
  const [row] = await db.select().from(clientPreferences).where(eq(clientPreferences.userId, userId));
  if (!row) return null;

  return { ...row, goals: row.goals as WellnessGoal[] };
}

export async function savePreferences(userId: string, values: IClientPreferences) {
  await db
    .insert(clientPreferences)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: clientPreferences.userId, set: { ...values, updatedAt: new Date() } });
}
