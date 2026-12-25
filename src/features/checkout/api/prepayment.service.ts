import { eq } from "drizzle-orm";
import { computeReliability, isEditable, listAppointments } from "@/entities/appointment";
import { notify } from "@/entities/notification";
import type { PaymentRow } from "@/entities/payment";
import { releasePromo } from "@/entities/promo";
import { notifyWaitlist } from "@/entities/waitlist";
import { lockWallet } from "@/entities/wallet";
import { appointments, db } from "@/shared/models";
import { audit } from "@/shared/services/audit/audit.service";

export async function cancelUnpaidPrepayment(payment: PaymentRow) {
  const appointmentId = payment.purpose === "appointment" ? payment.refId : null;
  if (!appointmentId) return;

  const cancelled = await db.transaction(async (tx) => {
    await lockWallet(tx, payment.userId);
    const [visit] = await tx.select().from(appointments).where(eq(appointments.id, appointmentId)).for("update");
    if (!visit || !isEditable(visit.status) || visit.paymentStatus !== "unpaid" || visit.paymentMethod !== "card") return null;
    const { tier } = computeReliability(await listAppointments({ userId: payment.userId }, tx));
    if (tier !== "prepay") return null;
    await tx.update(appointments).set({ status: "cancelled", cancelledAt: new Date() }).where(eq(appointments.id, visit.id));
    await releasePromo(tx, visit.promoCode);
    await audit({ id: payment.userId }, "appointment.status", { type: "appointment", id: visit.id }, { from: visit.status, to: "cancelled", note: "no prepayment" }, tx);

    return visit;
  });

  if (!cancelled) return;
  await notifyWaitlist(cancelled.masterId, cancelled.startsAt).catch(() => undefined);

  await notify(payment.userId, "Booking cancelled", "The prepayment was not received, so the time is free again. You can book and pay once more.", {
    link: "/dashboard/book",
    linkLabel: "Book",
  }).catch(() => undefined);
}
