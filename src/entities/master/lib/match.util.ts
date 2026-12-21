import type { PainFocus, WellnessGoal } from "@/shared/constants/wellness.constants";

export const GOAL_TO_FOCUS: Record<WellnessGoal, PainFocus[]> = {
  pain: ["lower_back", "neck", "posture", "joints"],
  stress: ["stress", "headache"],
  recovery: ["sports", "rehab"],
  sleep: ["stress"],
  skin: ["lymph"],
};

// interface
interface ICandidate { id: string; painFocus: string[]; experienceYears: number; locationId: string | null }

export function matchMasters<T extends ICandidate>(
  masters: T[],
  input: { goals: WellnessGoal[]; locationId: string | null; ratings?: Map<string, { average: number }> },
  limit = 3,
) {
  const wanted = new Set(input.goals.flatMap((g) => GOAL_TO_FOCUS[g]));

  return masters
    .filter((m) => !input.locationId || m.locationId === input.locationId)
    .map((m) => ({ master: m, score: m.painFocus.filter((f) => wanted.has(f as PainFocus)).length }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (input.ratings?.get(b.master.id)?.average ?? 0) - (input.ratings?.get(a.master.id)?.average ?? 0) ||
        b.master.experienceYears - a.master.experienceYears,
    )
    .slice(0, limit)
    .map((x) => x.master);
}
