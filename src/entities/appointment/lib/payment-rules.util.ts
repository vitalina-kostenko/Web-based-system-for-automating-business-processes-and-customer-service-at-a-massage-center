import type { PaymentMethod, PaymentStatus } from "../model/appointment.types";
import type { ReliabilityTier } from "./reliability.util";

export const FREE_FIRST_TAG = "free_first";

// interface
export type MethodOption = { method: PaymentMethod; available: boolean; reason?: string };

/** Які способи оплати доступні для запису. */
export function paymentOptions(input: {
  price: number;
  walletBalance: number;
  packageCredits: number;
  tier: ReliabilityTier;
}): MethodOption[] {
  const free = input.price === 0;
  return [
    {
      method: "package",
      available: input.packageCredits > 0,
      reason: input.packageCredits > 0 ? `Залишилось сеансів: ${input.packageCredits}` : "Немає пакета з цією процедурою",
    },
    {
      method: "wallet",
      available: free || input.walletBalance >= input.price,
      reason: free || input.walletBalance >= input.price ? `Баланс: ${input.walletBalance} ₴` : `Недостатньо коштів: ${input.walletBalance} ₴`,
    },
    { method: "card", available: !free, reason: free ? "Процедура безкоштовна" : undefined },
    {
      method: "onsite",
      available: free || input.tier !== "prepay",
      reason: free || input.tier !== "prepay" ? undefined : "Через неявки потрібна передоплата",
    },
  ];
}

/** Перша консультація лікаря безкоштовна: послуга з тегом free_first, яку клієнт ще не відвідував. */
export function isFreeFirstVisit(tags: string[], previousVisits: number) {
  return tags.includes(FREE_FIRST_TAG) && previousVisits === 0;
}

/**
 * Скасування. Клієнт попередив — гроші повертаються на гаманець, сеанс у пакет,
 * а скасування менш ніж за 24 год лише знижує рейтинг.
 */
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

/** Неявка без попередження: можна позначити лише після початку; неоплачений візит списується повністю. */
export function noShowOutcome(input: { paymentStatus: PaymentStatus; price: number; startsAt: Date; now?: Date }) {
  const now = input.now ?? new Date();
  if (now < input.startsAt) return { allowed: false as const, penalty: 0 };
  return { allowed: true as const, penalty: input.paymentStatus === "unpaid" ? input.price : 0 };
}
