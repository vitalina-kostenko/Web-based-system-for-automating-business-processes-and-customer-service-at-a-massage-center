import { eq } from "drizzle-orm";
import { createPayment, type PaymentRow } from "@/entities/payment";
import { getPackage } from "@/entities/package";
import { isEditable } from "@/entities/appointment";
import { SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { appointments, db } from "@/shared/models";

export async function canRetryPayment(payment: PaymentRow) {
  if (payment.status !== "failed" && payment.status !== "cancelled") return false;
  if (payment.purpose === "topup") return true;
  if (payment.purpose === "support") return payment.amount === SUPPORT_PRICE;

  if (payment.purpose === "package" && payment.refId) {
    const pkg = await getPackage(payment.refId);

    return Boolean(pkg?.active && pkg.price === payment.amount);
  }

  if (payment.purpose === "appointment" && payment.refId) {
    const [visit] = await db.select().from(appointments).where(eq(appointments.id, payment.refId));

    return Boolean(visit && visit.userId === payment.userId && visit.paymentStatus === "unpaid" && isEditable(visit.status));
  }

  return false;
}

export async function retryPayment(payment: PaymentRow) {
  if (!(await canRetryPayment(payment))) return null;

  return createPayment({ userId: payment.userId, purpose: payment.purpose, amount: payment.amount, refId: payment.refId ?? undefined });
}
