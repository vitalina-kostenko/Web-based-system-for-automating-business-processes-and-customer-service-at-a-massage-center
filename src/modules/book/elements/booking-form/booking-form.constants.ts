import { type PaymentMethod } from "@/entities/appointment/client";

// constant
export const METHOD_TITLES: Record<PaymentMethod, string> = {
  package: "Session from a package",
  wallet: "From wallet",
  card: "Card online",
  onsite: "On site after the visit",
};

export const STEP_ACTIONS = {
  master: "Choose a master",
  time: "Choose a time",
  summary: "To payment",
} as const;
