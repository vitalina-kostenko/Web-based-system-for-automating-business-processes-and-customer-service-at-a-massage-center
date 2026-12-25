import type { PaymentOutcome } from "@/entities/payment";

// constant
export const STAMPS: Record<PaymentOutcome, string> = {
  paid: "Paid (stamp)",
  failed: "Not paid (stamp)",
  cancelled: "Cancelled (stamp)",
};
