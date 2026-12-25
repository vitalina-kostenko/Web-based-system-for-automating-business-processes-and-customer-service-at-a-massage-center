import type { TestCardOutcome } from "@/entities/payment/client";

// constant
export const DEFAULT_TONE = "bg-[#1d4a3e]";

export const CARD_TONES: Record<TestCardOutcome, string> = {
  approve: DEFAULT_TONE,
  challenge: "bg-[#27496d]",
  no_funds: "bg-[#8a4a2b]",
  decline: "bg-[#6b2f45]",
};
