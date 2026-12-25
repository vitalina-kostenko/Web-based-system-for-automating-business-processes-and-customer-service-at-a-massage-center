import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db, payments, type DbExecutor } from "@/shared/models";
import { activeProvider } from "@/entities/payment/api/gateway.service";
import { sealPayment } from "@/entities/payment/lib/payment-guard.util";
import type { PaymentOutcome } from "@/entities/payment/model/gateway.types";

// interface
export type PaymentPurpose = (typeof payments.$inferInsert)["purpose"];
export type PaymentRow = typeof payments.$inferSelect;
type PaymentPatch = Partial<Pick<PaymentRow, "providerRef" | "cardMask" | "failureReason">>;

export async function createPayment(input: { userId: string; purpose: PaymentPurpose; amount: number; refId?: string }) {
  const id = randomUUID();
  const row = { id, provider: activeProvider(), userId: input.userId, purpose: input.purpose, amount: input.amount, refId: input.refId ?? null };
  await db.insert(payments).values({ ...row, seal: sealPayment(row), createdAt: new Date() });

  return id;
}

export async function getPayment(id: string) {
  const [row] = await db.select().from(payments).where(eq(payments.id, id));

  return row ?? null;
}

export async function getPaymentByRef(provider: string, providerRef: string) {
  const [row] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.provider, provider), eq(payments.providerRef, providerRef)));

  return row ?? null;
}

export async function patchPendingPayment(id: string, patch: PaymentPatch) {
  await db.update(payments).set(patch).where(and(eq(payments.id, id), eq(payments.status, "pending")));
}

export async function attachInvoice(id: string, invoice: { ref: string; pageUrl: string }) {
  const [row] = await db
    .update(payments)
    .set({ providerRef: invoice.ref, pageUrl: invoice.pageUrl })
    .where(and(eq(payments.id, id), eq(payments.status, "pending"), isNull(payments.providerRef)))
    .returning();

  return row ?? null;
}

export async function claimAttempt(id: string, limit: number) {
  const [row] = await db
    .update(payments)
    .set({ attempts: sql`${payments.attempts} + 1` })
    .where(and(eq(payments.id, id), eq(payments.status, "pending"), lt(payments.attempts, limit)))
    .returning({ attempts: payments.attempts });

  return row?.attempts ?? null;
}

export async function finishPayment(tx: DbExecutor, id: string, status: PaymentOutcome) {
  const [row] = await tx
    .update(payments)
    .set({ status, paidAt: status === "paid" ? new Date() : null })
    .where(and(eq(payments.id, id), eq(payments.status, "pending")))
    .returning();

  return row ?? null;
}

export async function reopenAsPaid(tx: DbExecutor, id: string) {
  const [row] = await tx
    .update(payments)
    .set({ status: "paid", paidAt: new Date() })
    .where(and(eq(payments.id, id), inArray(payments.status, ["failed", "cancelled"])))
    .returning();

  return row ?? null;
}

export async function listPaymentsToReconcile(createdBefore: Date, limit = 100) {
  return db
    .select()
    .from(payments)
    .where(and(eq(payments.status, "pending"), or(isNotNull(payments.pageUrl), lt(payments.createdAt, createdBefore))))
    .orderBy(asc(payments.createdAt))
    .limit(limit);
}
