import { translate } from "@/shared/i18n/translate.util";
import { CONSULTATION_TAG, type Intensity, type WellnessGoal } from "@/shared/constants/wellness.constants";

// interface
export interface IRecommendableService { id: string; name: string; category: string; tags: string[] }

export interface IRecommendation<T extends IRecommendableService> {
  service: T;
  score: number;
  matchedGoals: WellnessGoal[];
  intensityMatch: boolean;
}

const CATEGORY_TAGS: Record<string, string[]> = {
  Classic: ["pain", "stress", "medium"],
  Sport: ["recovery", "pain", "strong"],
  Relaxation: ["stress", "sleep", "soft"],
  Care: ["skin", "stress", "soft"],
  Correction: ["skin", "strong"],
};

export function effectiveTags(service: IRecommendableService) {
  return service.tags.length ? service.tags : (CATEGORY_TAGS[translate("en", service.category)] ?? []);
}

export function isConsultation(service: IRecommendableService) {
  return service.tags.includes(CONSULTATION_TAG);
}

export function recommendServices<T extends IRecommendableService>(
  services: T[],
  answers: { goals: WellnessGoal[]; intensity: Intensity },
  limit = 3,
): IRecommendation<T>[] {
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
