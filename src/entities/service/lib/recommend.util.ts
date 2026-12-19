import { CONSULTATION_TAG, type Intensity, type WellnessGoal } from "@/shared/config/wellness.config";

// interface
export type RecommendableService = { id: string; name: string; category: string; tags: string[] };
export type Recommendation<T extends RecommendableService> = {
  service: T;
  score: number;
  matchedGoals: WellnessGoal[];
  intensityMatch: boolean;
};

// Послуги, створені адміністратором без тегів, отримують теги за категорією.
const categoryTags: Record<string, string[]> = {
  Класичний: ["pain", "stress", "medium"],
  Спорт: ["recovery", "pain", "strong"],
  Релаксація: ["stress", "sleep", "soft"],
  Догляд: ["skin", "stress", "soft"],
  Корекція: ["skin", "strong"],
};

export function effectiveTags(service: RecommendableService) {
  return service.tags.length ? service.tags : (categoryTags[service.category] ?? []);
}

export function isConsultation(service: RecommendableService) {
  return service.tags.includes(CONSULTATION_TAG);
}

/**
 * Простий прозорий підбір: +2 за кожну ціль клієнта, яку закриває послуга,
 * +1 за збіг інтенсивності. Консультація не рекомендується, вона окрема платна послуга.
 */
export function recommendServices<T extends RecommendableService>(
  services: T[],
  answers: { goals: WellnessGoal[]; intensity: Intensity },
  limit = 3,
): Recommendation<T>[] {
  return services
    .filter((service) => !isConsultation(service))
    .map((service) => {
      const tags = effectiveTags(service);
      const matchedGoals = answers.goals.filter((goal) => tags.includes(goal));
      const intensityMatch = tags.includes(answers.intensity);
      return { service, matchedGoals, intensityMatch, score: matchedGoals.length * 2 + (intensityMatch ? 1 : 0) };
    })
    .filter((item) => item.matchedGoals.length > 0)
    .sort((a, b) => b.score - a.score || a.service.name.localeCompare(b.service.name, "uk"))
    .slice(0, limit);
}
