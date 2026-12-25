import { createSeal, isSealValid } from "@/shared/services/crypto/field-crypto.util";

// interface
interface ISealedFields { id: string; userId: string; purpose: string; refId: string | null; amount: number; provider: string }

// constant
export const PAYMENT_TTL_MS = 30 * 60_000;

// utils
const sealedText = (payment: ISealedFields) =>
  JSON.stringify([payment.id, payment.userId, payment.purpose, payment.refId, payment.amount, payment.provider]);

export const sealPayment = (payment: ISealedFields) => createSeal(sealedText(payment));

export const isPaymentGenuine = (payment: ISealedFields & { seal: string | null }) => isSealValid(sealedText(payment), payment.seal);

export function isPaymentExpired(payment: { status: string; pageUrl: string | null; createdAt: Date }, now = Date.now()) {
  return payment.status === "pending" && !payment.pageUrl && now - payment.createdAt.getTime() > PAYMENT_TTL_MS;
}
