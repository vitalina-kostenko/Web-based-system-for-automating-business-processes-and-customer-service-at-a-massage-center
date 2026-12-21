export const WELLNESS_GOALS = ["pain", "stress", "recovery", "sleep", "skin"] as const;
export type WellnessGoal = (typeof WELLNESS_GOALS)[number];

export const GOAL_LABELS: Record<WellnessGoal, string> = {
  pain: "Relieve back or neck pain",
  stress: "Relieve stress and tension",
  recovery: "Recover after sport",
  sleep: "Sleep better",
  skin: "Skin tone and care",
};

export const INTENSITIES = ["soft", "medium", "strong"] as const;
export type Intensity = (typeof INTENSITIES)[number];

export const INTENSITY_LABELS: Record<Intensity, string> = {
  soft: "Gentle",
  medium: "Moderate",
  strong: "Firm",
};

export const VISIT_FREQUENCIES = [7, 14, 30, 60] as const;
export type VisitFrequency = (typeof VISIT_FREQUENCIES)[number];

export const FREQUENCY_LABELS: Record<VisitFrequency, string> = {
  7: "Weekly",
  14: "Every two weeks",
  30: "Once a month",
  60: "Every two months",
};

export const TIMES_OF_DAY = ["morning", "day", "evening"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: "Morning (9–12)",
  day: "Daytime (12–17)",
  evening: "Evening (17–20)",
};

export const MAX_GOALS = 3;

export type PaidOfferId = "consultation" | "plan" | "tracking";
export interface IPaidOffer { id: PaidOfferId; title: string; price: string; description: string; available: boolean }
export const CONSULTATION_TAG = "consultation";

export const PAID_OFFERS: IPaidOffer[] = [
  {
    id: "consultation",
    title: "Consultation with a master",
    price: "400 ₴",
    description: "30 minutes: we go through your goals, well-being and contraindications in person.",
    available: true,
  },
  {
    id: "plan",
    title: "Personal plan",
    price: "900 ₴",
    description: "After the consultation, the master builds a 4-week plan of sessions, exercises and meditations.",
    available: false,
  },
  {
    id: "tracking",
    title: "Well-being tracking",
    price: "250 ₴ / mo",
    description: "A diary of sleep, pain and mood with a progress chart that your master can see.",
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
  lower_back: "Lower back pain",
  neck: "Neck and shoulders",
  headache: "Tension headache",
  sports: "Sports overload",
  posture: "Posture problems",
  joints: "Joint stiffness",
  stress: "Stress and insomnia",
  lymph: "Swelling, lymphatic drainage",
  pregnancy: "Prenatal massage",
  rehab: "Recovery after injuries",
};
