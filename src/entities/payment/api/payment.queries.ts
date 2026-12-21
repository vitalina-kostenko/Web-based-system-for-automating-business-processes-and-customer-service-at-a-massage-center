import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, payments, type DbExecutor } from "@/shared/models";

// interface
export type PaymentPurpose = (typeof payments.$inferInsert)["purpose"];
export type PaymentRow = typeof payments.$inferSelect;

export const PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER ?? "mock";

export async function createPayment(input: { userId: string; purpose: PaymentPurpose; amount: number; refId?: string }) {
  const id = randomUUID();
  await db.insert(payments).values({ id, provider: PAYMENT_PROVIDER, ...input });

  return id;
}

export async function getPayment(id: string) {
  const [row] = await db.select().from(payments).where(eq(payments.id, id));

  return row ?? null;
}

export async function finishPayment(tx: DbExecutor, id: string, status: "paid" | "failed" | "cancelled") {
  const [row] = await tx
    .update(payments)
    .set({ status, paidAt: status === "paid" ? new Date() : null })
    .where(and(eq(payments.id, id), eq(payments.status, "pending")))
    .returning();

  return row ?? null;
}
