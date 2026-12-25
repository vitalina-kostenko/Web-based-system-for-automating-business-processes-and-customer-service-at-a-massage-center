import type { PaymentOutcome, PaymentPurpose } from "@/entities/payment";

// interface
export interface ISettlementNotice { title: string; body: string; link: string; linkLabel: string; rows: { label: string; value: string }[] }

// constant
const SUBJECTS: Record<PaymentPurpose, { what: string; link: string; linkLabel: string }> = {
  topup: { what: "Wallet top-up", link: "/dashboard/wallet", linkLabel: "Open wallet" },
  appointment: { what: "Booking payment", link: "/dashboard/appointments", linkLabel: "My bookings" },
  package: { what: "Package purchase", link: "/dashboard/wallet", linkLabel: "My packages" },
  support: { what: "Chat support", link: "/dashboard/messages", linkLabel: "Open chat" },
  order: { what: "Shop order", link: "/dashboard/shop", linkLabel: "Shop" },
  certificate: { what: "Gift certificate", link: "/dashboard/certificates", linkLabel: "My certificates" },
};

// utils
export function settlementNotice(purpose: PaymentPurpose, outcome: PaymentOutcome, amount: number): ISettlementNotice {
  const subject = SUBJECTS[purpose];

  const rows = [
    { label: "Purpose", value: subject.what },
    { label: "Amount due", value: `${amount} ₴` },
  ];

  if (outcome === "paid") {
    return { title: "Payment succeeded", body: `${subject.what}: we received ${amount} ₴. Thank you!`, link: subject.link, linkLabel: subject.linkLabel, rows };
  }

  if (outcome === "cancelled") {
    return { title: "Payment cancelled", body: `${subject.what}: the payment was cancelled, no money was charged.`, link: subject.link, linkLabel: subject.linkLabel, rows };
  }

  return { title: "Payment failed", body: `${subject.what}: the payment failed, no money was charged. Try again or choose another payment method.`, link: subject.link, linkLabel: subject.linkLabel, rows };
}
