import { and, eq } from "drizzle-orm";
import { appointments, db } from "@/shared/models";
import { finishPayment, isPaymentGenuine, reopenAsPaid, type PaymentOutcome, type PaymentRow } from "@/entities/payment";
import { moveCertificate } from "@/entities/certificate";
import { extendSupport } from "@/entities/chat";
import { grantPackage } from "@/entities/package";
import { moveOrder, releaseStock } from "@/entities/shop";
import { addEntry, lockWallet, topupBonus } from "@/entities/wallet";
import { audit } from "@/shared/services/audit/audit.service";
import { notify } from "@/entities/notification";
import { cancelUnpaidPrepayment } from "@/features/checkout/api/prepayment.service";
import { settlementNotice } from "@/features/checkout/lib/settlement-notice.util";

class TamperedPayment extends Error {
  constructor(readonly payment: PaymentRow) {
    super("The payment does not match its seal");
  }
}

function assertGenuine(payment: PaymentRow) {
  if (!isPaymentGenuine(payment)) throw new TamperedPayment(payment);
}

async function reportTampering(error: unknown) {
  if (!(error instanceof TamperedPayment)) throw error;
  console.error("[payment] seal mismatch", error.payment.id);
  await audit({ id: error.payment.userId }, "payment.tampered", { type: "payment", id: error.payment.id }, { amount: error.payment.amount });

  return null;
}

export async function settlePayment(paymentId: string, outcome: PaymentOutcome, options: { silent?: boolean } = {}) {
  const payment = await settleInTransaction(paymentId, outcome).catch(reportTampering);

  if (payment && !options.silent) {
    const notice = settlementNotice(payment.purpose, outcome, payment.amount);
    await notify(payment.userId, notice.title, notice.body, { link: notice.link, linkLabel: notice.linkLabel, rows: notice.rows }).catch(() => undefined);
  }

  if (payment && outcome !== "paid") await cancelUnpaidPrepayment(payment);

  return payment;
}

export async function settleLatePayment(paymentId: string) {
  const payment = await db.transaction(async (tx) => {
    const late = await reopenAsPaid(tx, paymentId);
    if (!late) return null;
    assertGenuine(late);
    await lockWallet(tx, late.userId);
    await addEntry(tx, { userId: late.userId, amount: late.amount, kind: "refund", description: "Refund: the bank confirmed the payment after it was closed" });
    await audit({ id: late.userId }, "payment.settled", { type: "payment", id: late.id }, { purpose: late.purpose, amount: late.amount, outcome: "late" }, tx);

    return late;
  }).catch(reportTampering);

  if (payment) {
    await notify(payment.userId, "Payment returned to the wallet", "The bank confirmed the payment after it was closed, so the money is now in your wallet.", {
      link: "/dashboard/wallet",
      linkLabel: "Open wallet",
      rows: [{ label: "Amount due", value: `${payment.amount} ₴` }],
    }).catch(() => undefined);
  }

  return payment;
}

async function settleInTransaction(paymentId: string, outcome: PaymentOutcome) {
  return db.transaction(async (tx) => {
    const payment: PaymentRow | null = await finishPayment(tx, paymentId, outcome);
    if (!payment) return payment;
    if (outcome === "paid") assertGenuine(payment);


    await audit({ id: payment.userId }, "payment.settled", { type: "payment", id: payment.id }, {
      purpose: payment.purpose,
      amount: payment.amount,
      outcome,
    }, tx);

    if (payment.purpose === "order" && payment.refId && outcome !== "paid") {
      const cancelled = await moveOrder(tx, payment.refId, ["awaiting_payment"], "cancelled");
      if (cancelled) await releaseStock(tx, payment.refId);
    }

    if (payment.purpose === "certificate" && payment.refId && outcome !== "paid") await moveCertificate(tx, payment.refId, "cancelled");

    if (outcome !== "paid") return payment;
    await lockWallet(tx, payment.userId);

    if (payment.purpose === "topup") {
      await addEntry(tx, { userId: payment.userId, amount: payment.amount, kind: "topup", description: "Wallet top-up by card" });
      const bonus = topupBonus(payment.amount);
      if (bonus) await addEntry(tx, { userId: payment.userId, amount: bonus, kind: "bonus", description: "Top-up bonus" });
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
          description: "Refund: booking cancelled before the payment was completed",
          appointmentId: payment.refId,
        });

        if (updated) await tx.update(appointments).set({ paymentStatus: "refunded" }).where(eq(appointments.id, payment.refId));
      }
    }

    if (payment.purpose === "order" && payment.refId) {
      const paid = await moveOrder(tx, payment.refId, ["awaiting_payment"], "paid");

      if (!paid) {
        await addEntry(tx, { userId: payment.userId, amount: payment.amount, kind: "refund", description: "Refund: order cancelled before the payment was completed" });
      }
    }

    if (payment.purpose === "certificate" && payment.refId && !(await moveCertificate(tx, payment.refId, "active"))) {
      await addEntry(tx, { userId: payment.userId, amount: payment.amount, kind: "refund", description: "Refund: the certificate was cancelled before the payment was completed" });
    }

    if (payment.purpose === "package" && payment.refId) await grantPackage(tx, payment.userId, payment.refId);

    if (payment.purpose === "support") await extendSupport(tx, payment.userId);

    return payment;
  });
}
