import { eq } from "drizzle-orm";
import { notify } from "@/entities/notification";
import { flagPayment, type PaymentRow } from "@/entities/payment";
import { db, user } from "@/shared/models";
import { audit } from "@/shared/services/audit/audit.service";

// constant
const REVERSED = "The bank returned this payment";

export async function reportReversal(payment: PaymentRow) {
  if (!(await flagPayment(payment.id, "paid", REVERSED))) return;
  await audit({ id: payment.userId }, "payment.reversed", { type: "payment", id: payment.id }, { purpose: payment.purpose, amount: payment.amount });
  const admins = await db.select({ id: user.id }).from(user).where(eq(user.role, "admin"));

  for (const admin of admins) {
    await notify(admin.id, "The bank returned a payment", "The purchase was not cancelled automatically. Check the client's wallet and booking.", {
      link: "/dashboard/admin/audit",
      linkLabel: "Activity log",
      rows: [
        { label: "Payment number", value: payment.id.slice(0, 8).toUpperCase() },
        { label: "Paid amount", value: `${payment.amount} ₴` },
      ],
    }).catch(() => undefined);
  }
}
