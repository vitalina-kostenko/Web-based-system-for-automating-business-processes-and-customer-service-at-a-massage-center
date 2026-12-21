import { and, eq } from "drizzle-orm";
import { appointments, db } from "@/shared/models";
import { cancellationOutcome, noShowOutcome, type AppointmentRow, type AppointmentStatus } from "@/entities/appointment";
import { returnCredit } from "@/entities/package";
import { addEntry, chargeWallet, lockWallet } from "@/entities/wallet";
import { formatPrice } from "@/shared/utils/format.util";
import type { ActionResult } from "@/shared/interfaces";

// interface
export type StatusChangeResult = ActionResult<{ note: string }>;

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
            description: "Refund for a cancelled booking",
            appointmentId: appointment.id,
          });

          patch.paymentStatus = "refunded";
          note = `The funds (${formatPrice(outcome.refundToWallet)}) were returned to your wallet.`;
        }

        if (outcome.returnCredit && appointment.clientPackageId) {
          await returnCredit(tx, appointment.clientPackageId, appointment.serviceId);
          patch.paymentStatus = "refunded";
          note = "The session was returned to the package.";
        }
      }

      if (status === "no_show") {
        const outcome = noShowOutcome({ ...appointment, now });
        if (!outcome.allowed) return { ok: false, error: "A no-show can only be marked after the visit has started" };

        if (outcome.penalty > 0) {
          await chargeWallet(tx, {
            userId: appointment.userId,
            amount: outcome.penalty,
            kind: "penalty",
            description: "No-show without notice",
            appointmentId: appointment.id,
            allowNegative: true,
          });

          patch.paymentStatus = "paid";
          patch.paymentMethod = "wallet";
          note = `${formatPrice(outcome.penalty)} was charged from the wallet according to the centre's rules.`;
        }
      }

      if (status === "completed" && appointment.paymentStatus === "unpaid") patch.paymentStatus = "paid";

      const [updated] = await tx
        .update(appointments)
        .set(patch)
        .where(and(eq(appointments.id, appointment.id), eq(appointments.status, appointment.status)))
        .returning({ id: appointments.id });

      if (!updated) throw new Error("The booking has already changed, refresh the page");

      return { ok: true, note };
    })
    .catch((error: Error) => ({ ok: false as const, error: error.message }));
}
