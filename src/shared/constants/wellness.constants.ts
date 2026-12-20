export const WELLNESS_GOALS = ["pain", "stress", "recovery", "sleep", "skin"] as const;
export type WellnessGoal = (typeof WELLNESS_GOALS)[number];
export const GOAL_LABELS: Record<WellnessGoal, string> = {
  pain: "Зняти біль у спині чи шиї",
  stress: "Зняти стрес і напругу",
  recovery: "Відновитись після спорту",
  sleep: "Краще спати",
  skin: "Тонус і догляд за шкірою",
};

export const INTENSITIES = ["soft", "medium", "strong"] as const;
export type Intensity = (typeof INTENSITIES)[number];
export const INTENSITY_LABELS: Record<Intensity, string> = {
  soft: "М'яко",
  medium: "Помірно",
  strong: "Відчутно",
};

export const VISIT_FREQUENCIES = [7, 14, 30, 60] as const;
export type VisitFrequency = (typeof VISIT_FREQUENCIES)[number];
export const FREQUENCY_LABELS: Record<VisitFrequency, string> = {
  7: "Щотижня",
  14: "Раз на два тижні",
  30: "Раз на місяць",
  60: "Раз на два місяці",
};

export const TIMES_OF_DAY = ["morning", "day", "evening"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];
export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: "Зранку (9–12)",
  day: "Вдень (12–17)",
  evening: "Увечері (17–20)",
};

export const MAX_GOALS = 3;

export type PaidOfferId = "consultation" | "plan" | "tracking";
export interface IPaidOffer { id: PaidOfferId; title: string; price: string; description: string; available: boolean }
export const CONSULTATION_TAG = "consultation";
export const PAID_OFFERS: IPaidOffer[] = [
  {
    id: "consultation",
    title: "Консультація з майстром",
    price: "400 ₴",
    description: "30 хвилин: розбираємо ваші цілі, самопочуття й протипоказання наживо.",
    available: true,
  },
  {
    id: "plan",
    title: "Індивідуальний план",
    price: "900 ₴",
    description: "Майстер складає план сеансів, вправ і медитацій на 4 тижні після консультації.",
    available: false,
  },
  {
    id: "tracking",
    title: "Відстеження самопочуття",
    price: "250 ₴ / міс",
    description: "Щоденник сну, болю й настрою з графіком прогресу, який бачить ваш майстер.",
    available: false,
  },
];

export const TOPUP_MIN = 100;
export const TOPUP_MAX = 50_000;
export const TOPUP_BONUS_FROM = 3000;
export const TOPUP_BONUS_PERCENT = 5;
export const FREE_SUPPORT_DAYS = 3;
export const SUPPORT_PRICE = 150;
export const SUPPORT_DAYS = 30;
export const LATE_CANCEL_HOURS = 24;

export const PAIN_FOCUS_OPTIONS = [
  "lower_back",
  "neck",
  "headache",
  "sports",
  "posture",
  "joints",
  "stress",
  "lymph",
  "pregnancy",
  "rehab",
] as const;
export type PainFocus = (typeof PAIN_FOCUS_OPTIONS)[number];
export const PAIN_FOCUS_LABELS: Record<PainFocus, string> = {
  lower_back: "Біль у попереку",
  neck: "Шия й плечі",
  headache: "Головний біль напруги",
  sports: "Спортивні перевантаження",
  posture: "Порушення постави",
  joints: "Скутість суглобів",
  stress: "Стрес і безсоння",
  lymph: "Набряки, лімфодренаж",
  pregnancy: "Масаж для вагітних",
  rehab: "Відновлення після травм",
};
