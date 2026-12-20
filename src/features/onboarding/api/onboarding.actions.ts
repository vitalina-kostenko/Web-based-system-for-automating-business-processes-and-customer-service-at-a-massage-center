"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { savePreferences } from "@/entities/preference";
import { listLocations, setPreferredLocation } from "@/entities/location";
import { requireUser } from "@/shared/services/auth/session.service";
import { INTENSITIES, MAX_GOALS, TIMES_OF_DAY, VISIT_FREQUENCIES, WELLNESS_GOALS } from "@/shared/constants/wellness.constants";

const schema = z.object({
  goals: z.array(z.enum(WELLNESS_GOALS)).min(1).max(MAX_GOALS),
  intensity: z.enum(INTENSITIES),
  frequencyDays: z.number().refine((value) => (VISIT_FREQUENCIES as readonly number[]).includes(value)),
  timeOfDay: z.enum(TIMES_OF_DAY),
  reminders: z.boolean(),
  locationId: z.string().optional(),
});

export type OnboardingInput = z.infer<typeof schema>;

export async function saveOnboardingAction(input: OnboardingInput) {
  const limited = await actionLimit("saveOnboardingAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Перевірте відповіді" };
  const { locationId, ...answers } = parsed.data;
  await savePreferences(user.id, { ...answers, goals: [...new Set(answers.goals)] });
  if (locationId && (await listLocations()).some((l) => l.id === locationId)) await setPreferredLocation(user.id, locationId);
  revalidatePath("/dashboard", "layout");
  return { ok: true as const };
}
