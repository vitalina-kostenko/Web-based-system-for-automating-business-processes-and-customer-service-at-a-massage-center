// Відповіді онбордингу. Ключі зберігаються в базі, підписи показуються в інтерфейсі.

export const wellnessGoals = ["pain", "stress", "recovery", "sleep", "skin"] as const;
export type WellnessGoal = (typeof wellnessGoals)[number];
export const goalLabels: Record<WellnessGoal, string> = {
  pain: "Зняти біль у спині чи шиї",
  stress: "Зняти стрес і напругу",
  recovery: "Відновитись після спорту",
  sleep: "Краще спати",
  skin: "Тонус і догляд за шкірою",
};

export const intensities = ["soft", "medium", "strong"] as const;
export type Intensity = (typeof intensities)[number];
export const intensityLabels: Record<Intensity, string> = {
  soft: "М'яко",
  medium: "Помірно",
  strong: "Відчутно",
};

export const visitFrequencies = [7, 14, 30, 60] as const;
export type VisitFrequency = (typeof visitFrequencies)[number];
export const frequencyLabels: Record<VisitFrequency, string> = {
  7: "Щотижня",
  14: "Раз на два тижні",
  30: "Раз на місяць",
  60: "Раз на два місяці",
};

export const timesOfDay = ["morning", "day", "evening"] as const;
export type TimeOfDay = (typeof timesOfDay)[number];
export const timeOfDayLabels: Record<TimeOfDay, string> = {
  morning: "Зранку (9–12)",
  day: "Вдень (12–17)",
  evening: "Увечері (17–20)",
};

export const MAX_GOALS = 3;

// Платні послуги центру. Онбординг, підбір масажу, нагадування й календар безкоштовні.
export type PaidOfferId = "consultation" | "plan" | "tracking";
export type PaidOffer = { id: PaidOfferId; title: string; price: string; description: string; available: boolean };
export const CONSULTATION_TAG = "consultation";
export const paidOffers: PaidOffer[] = [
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

// Гаманець і доступи.
export const TOPUP_MIN = 100;
export const TOPUP_MAX = 50_000;
export const TOPUP_BONUS_FROM = 3000;
export const TOPUP_BONUS_PERCENT = 5;
export const FREE_SUPPORT_DAYS = 3;
export const SUPPORT_PRICE = 150;
export const SUPPORT_DAYS = 30;
export const LATE_CANCEL_HOURS = 24;

// Профіль майстра: з якими болями й станами працює.
export const painFocusOptions = [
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
export type PainFocus = (typeof painFocusOptions)[number];
export const painFocusLabels: Record<PainFocus, string> = {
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
