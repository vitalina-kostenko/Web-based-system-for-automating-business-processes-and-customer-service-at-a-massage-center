import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { appointments, db, subscriptions } from "@/shared/models";
import { finishPayment, type PaymentRow } from "@/entities/payment";
import { grantPackage } from "@/entities/package";
import { moveOrder, releaseStock } from "@/entities/shop";
import { addEntry, lockWallet, topupBonus } from "@/entities/wallet";
import { SUPPORT_DAYS } from "@/shared/constants/wellness.constants";
import { audit } from "@/shared/services/audit/audit.service";
import { notify } from "@/entities/notification";
import { settlementNotice } from "../lib/settlement-notice.util";

const DAY = 86_400_000;

export async function settlePayment(paymentId: string, outcome: "paid" | "failed" | "cancelled") {
  const payment = await settleInTransaction(paymentId, outcome);
  // Told only after the commit, so nobody gets a letter about money that was rolled back.
  if (payment) {
    const notice = settlementNotice(payment.purpose, outcome, payment.amount);
    await notify(payment.userId, notice.title, notice.body, { link: notice.link, linkLabel: notice.linkLabel, rows: notice.rows }).catch(() => undefined);
  }
  return payment;
}

async function settleInTransaction(paymentId: string, outcome: "paid" | "failed" | "cancelled") {
  return db.transaction(async (tx) => {
    const payment: PaymentRow | null = await finishPayment(tx, paymentId, outcome);
    if (!payment) return payment;
    await audit({ id: payment.userId }, "payment.settled", { type: "payment", id: payment.id }, {
      purpose: payment.purpose,
      amount: payment.amount,
      outcome,
    }, tx);
    if (payment.purpose === "order" && payment.refId && outcome !== "paid") {
      const cancelled = await moveOrder(tx, payment.refId, ["awaiting_payment"], "cancelled");
      if (cancelled) await releaseStock(tx, payment.refId);
    }
    if (outcome !== "paid") return payment;
    await lockWallet(tx, payment.userId);

    if (payment.purpose === "topup") {
      await addEntry(tx, { userId: payment.userId, amount: payment.amount, kind: "topup", description: "Поповнення гаманця карткою" });
      const bonus = topupBonus(payment.amount);
      if (bonus) await addEntry(tx, { userId: payment.userId, amount: bonus, kind: "bonus", description: "Бонус за поповнення" });
    }

    if (payment.purpose === "appointment" && payment.refId) {
      const [updated] = await tx
        .update(appointments)
        .set({ paymentStatus: "paid", paymentMethod: "card" })
        .where(and(eq(appointments.id, payment.refId), eq(appointments.paymentStatus, "unpaid")))
        .returning({ status: appointments.status });
      if (!updated || updated.status === "cancelled") {
        await addEntry(tx, {
          userId: payment.userId,
          amount: payment.amount,
          kind: "refund",
          description: "Повернення: запис скасовано до завершення оплати",
          appointmentId: payment.refId,
        });
      }
    }

    if (payment.purpose === "order" && payment.refId) {
      const paid = await moveOrder(tx, payment.refId, ["awaiting_payment"], "paid");
      if (!paid) {
        await addEntry(tx, { userId: payment.userId, amount: payment.amount, kind: "refund", description: "Повернення: замовлення скасовано до завершення оплати" });
      }
    }

    if (payment.purpose === "package" && payment.refId) await grantPackage(tx, payment.userId, payment.refId);

    if (payment.purpose === "support") {
      await tx
        .insert(subscriptions)
        .values({ id: randomUUID(), userId: payment.userId, kind: "support", validUntil: new Date(Date.now() + SUPPORT_DAYS * DAY) });
    }
    return payment;
  });
}

export const returnPathByPurpose: Record<PaymentRow["purpose"], string> = {
  topup: "/dashboard/wallet",
  appointment: "/dashboard/appointments",
  package: "/dashboard/wallet",
  support: "/dashboard/messages",
  order: "/dashboard/shop",
};
