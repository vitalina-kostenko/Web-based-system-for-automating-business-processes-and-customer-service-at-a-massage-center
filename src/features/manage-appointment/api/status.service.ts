import { and, eq } from "drizzle-orm";
import { appointments, db } from "@/shared/models";
import { cancellationOutcome, noShowOutcome, type AppointmentStatus } from "@/entities/appointment";
import { returnCredit } from "@/entities/package";
import { addEntry, chargeWallet, lockWallet } from "@/entities/wallet";
import { formatPrice } from "@/shared/utils/format.util";

// interface
type AppointmentRow = typeof appointments.$inferSelect;
export type StatusChangeResult = { ok: true; note: string } | { ok: false; error: string };

export async function applyStatusChange(
  appointment: AppointmentRow,
  status: AppointmentStatus,
  options: { byOwner: boolean; now?: Date },
): Promise<StatusChangeResult> {
  const now = options.now ?? new Date();
  let note = "";
  return db
    .transaction(async (tx): Promise<StatusChangeResult> => {
      const patch: Partial<typeof appointments.$inferInsert> = { status };

      if (status === "cancelled") {
        const outcome = cancellationOutcome({ ...appointment, byOwner: options.byOwner, now });
        patch.cancelledAt = now;
        patch.lateCancel = outcome.lateCancel;
        if (outcome.refundToWallet > 0) {
          await lockWallet(tx, appointment.userId);
          await addEntry(tx, {
            userId: appointment.userId,
            amount: outcome.refundToWallet,
            kind: "refund",
            description: "Повернення за скасований запис",
            appointmentId: appointment.id,
          });
          patch.paymentStatus = "refunded";
          note = ` Кошти (${formatPrice(outcome.refundToWallet)}) повернуто на гаманець.`;
        }
        if (outcome.returnCredit && appointment.clientPackageId) {
          await returnCredit(tx, appointment.clientPackageId, appointment.serviceId);
          patch.paymentStatus = "refunded";
          note = " Сеанс повернуто в пакет.";
        }
      }

      if (status === "no_show") {
        const outcome = noShowOutcome({ ...appointment, now });
        if (!outcome.allowed) return { ok: false, error: "Неявку можна позначити лише після початку візиту" };
        if (outcome.penalty > 0) {
          await chargeWallet(tx, {
            userId: appointment.userId,
            amount: outcome.penalty,
            kind: "penalty",
            description: "Неявка без попередження",
            appointmentId: appointment.id,
            allowNegative: true,
          });
          patch.paymentStatus = "paid";
          patch.paymentMethod = "wallet";
          note = ` З гаманця списано ${formatPrice(outcome.penalty)} за правилами центру.`;
        }
      }

      if (status === "completed" && appointment.paymentStatus === "unpaid") patch.paymentStatus = "paid";

      const [updated] = await tx
        .update(appointments)
        .set(patch)
        .where(and(eq(appointments.id, appointment.id), eq(appointments.status, appointment.status)))
        .returning({ id: appointments.id });
      if (!updated) throw new Error("Запис уже змінено, оновіть сторінку");
      return { ok: true, note };
    })
    .catch((error: Error) => ({ ok: false as const, error: error.message }));
}
