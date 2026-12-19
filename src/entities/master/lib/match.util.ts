import type { PainFocus, WellnessGoal } from "@/shared/config/wellness.config";

// Які напрями роботи майстра закривають ціль клієнта з опитування.
export const goalToFocus: Record<WellnessGoal, PainFocus[]> = {
  pain: ["lower_back", "neck", "posture", "joints"],
  stress: ["stress", "headache"],
  recovery: ["sports", "rehab"],
  sleep: ["stress"],
  skin: ["lymph"],
};

// interface
type Candidate = { id: string; painFocus: string[]; experienceYears: number; locationId: string | null };

/**
 * Найкращі майстри для клієнта: лише в обраному місті, +1 за кожен збіг напряму з цілями,
 * далі вищий рейтинг і більший досвід.
 */
export function matchMasters<T extends Candidate>(
  masters: T[],
  input: { goals: WellnessGoal[]; locationId: string | null; ratings?: Map<string, { average: number }> },
  limit = 3,
) {
  const wanted = new Set(input.goals.flatMap((g) => goalToFocus[g]));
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
