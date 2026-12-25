import type { PaymentPurpose } from "@/entities/payment";

// constant
export const PAYMENT_TITLES: Record<PaymentPurpose, string> = {
  topup: "Wallet top-up",
  appointment: "Booking payment",
  package: "Package purchase",
  support: "30 days of support",
  order: "Shop order",
  certificate: "Gift certificate",
};
