import type { PaymentMethod, PaymentStatus } from "@/entities/appointment/model/appointment.types";
import type { ReliabilityTier } from "@/entities/appointment/lib/reliability.util";

export const FREE_FIRST_TAG = "free_first";

// interface
export interface IMethodOption { method: PaymentMethod; available: boolean; reason?: string }

export function paymentOptions(input: {
  price: number;
  walletBalance: number;
  packageCredits: number;
  tier: ReliabilityTier;
}): IMethodOption[] {
  const free = input.price === 0;

  return [
    {
      method: "package",
      available: input.packageCredits > 0,
      reason: input.packageCredits > 0 ? `Sessions left: ${input.packageCredits}` : "No package with this treatment",
    },
    {
      method: "wallet",
      available: free || input.walletBalance >= input.price,
      reason: free || input.walletBalance >= input.price ? `Balance: ${input.walletBalance} ₴` : `Insufficient funds: ${input.walletBalance} ₴`,
    },
    { method: "card", available: !free, reason: free ? "The treatment is free" : undefined },
    {
      method: "onsite",
      available: free || input.tier !== "prepay",
      reason: free || input.tier !== "prepay" ? undefined : "Prepayment is required because of no-shows",
    },
  ];
}

export function isFreeFirstVisit(tags: string[], previousVisits: number) {
  return tags.includes(FREE_FIRST_TAG) && previousVisits === 0;
}

export function cancellationOutcome(input: {
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  price: number;
  startsAt: Date;
  byOwner: boolean;
  now?: Date;
  lateHours?: number;
}) {
  const now = input.now ?? new Date();
  const lateCancel = input.byOwner && input.startsAt.getTime() - now.getTime() < (input.lateHours ?? 24) * 3_600_000;
  const paid = input.paymentStatus === "paid";

  return {
    lateCancel,
    refundToWallet: paid && (input.paymentMethod === "wallet" || input.paymentMethod === "card") ? input.price : 0,
    returnCredit: paid && input.paymentMethod === "package",
  };
}

export function noShowOutcome(input: { paymentStatus: PaymentStatus; price: number; startsAt: Date; now?: Date }) {
  const now = input.now ?? new Date();
  if (now < input.startsAt) return { allowed: false as const, penalty: 0 };

  return { allowed: true as const, penalty: input.paymentStatus === "unpaid" ? input.price : 0 };
}
