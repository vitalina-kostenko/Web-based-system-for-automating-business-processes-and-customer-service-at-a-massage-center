"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPayment, type PaymentRow } from "@/entities/payment";
import { CARD_PAUSED, isCardPaused } from "@/features/checkout/api/card-guard.service";
import { retryPayment } from "@/features/checkout/api/retry.service";
import { cancelPayment, closeIfExpired, openInvoice } from "@/features/checkout/api/sync.service";
import { chargeTestCard, confirmTestCard, type TestBankResult } from "@/features/checkout/api/test-bank.service";
import { fail, type ActionResult } from "@/shared/interfaces";
import { requireUser } from "@/shared/services/auth/session.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";

const paymentSchema = z.object({ paymentId: z.string().min(1).max(64) });

const cardSchema = paymentSchema.extend({
  number: z.string().max(24),
  expiry: z.string().max(5),
  cvc: z.string().max(4),
});

const codeSchema = paymentSchema.extend({ code: z.string().max(10) });

async function loadOwnPayment(paymentId: string): Promise<ActionResult<{ payment: PaymentRow }>> {
  const user = await requireUser();
  const limit = await rateLimit(`checkout:${user.id}`, 20, 60);
  if (!limit.allowed) return fail(limitMessage(limit));
  const payment = await getPayment(paymentId);

  return payment && payment.userId === user.id ? { ok: true, payment: await closeIfExpired(payment) } : fail("Payment not found");
}

export async function payWithTestCardAction(input: z.infer<typeof cardSchema>): Promise<TestBankResult> {
  const parsed = cardSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const { paymentId, ...card } = parsed.data;
  const own = await loadOwnPayment(paymentId);
  if (!own.ok) return own;
  const result = await chargeTestCard(own.payment, card);
  if (result.ok && result.step === "done") revalidatePath("/dashboard", "layout");

  return result;
}

export async function confirmTestCardAction(input: z.infer<typeof codeSchema>): Promise<TestBankResult> {
  const parsed = codeSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const own = await loadOwnPayment(parsed.data.paymentId);
  if (!own.ok) return own;
  const result = await confirmTestCard(own.payment, parsed.data.code.trim());
  if (result.ok) revalidatePath("/dashboard", "layout");

  return result;
}

export async function openInvoiceAction(input: z.infer<typeof paymentSchema>): Promise<ActionResult<{ url: string }>> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const own = await loadOwnPayment(parsed.data.paymentId);
  if (!own.ok) return own;
  if (await isCardPaused(own.payment.userId)) return fail(CARD_PAUSED);

  try {
    const url = await openInvoice(own.payment);

    return url ? { ok: true, url } : fail("This payment has already been processed.");
  } catch (error) {
    console.error("[payment] invoice failed", own.payment.id, error);

    return fail("Card payment is temporarily unavailable. Try again later.");
  }
}

export async function cancelPaymentAction(input: z.infer<typeof paymentSchema>): Promise<ActionResult> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const own = await loadOwnPayment(parsed.data.paymentId);
  if (!own.ok) return own;

  try {
    const payment = await cancelPayment(own.payment);
    revalidatePath("/dashboard", "layout");

    return payment.status === "pending" ? fail("The bank is still processing the payment. Try again in a minute.") : { ok: true };
  } catch (error) {
    console.error("[payment] cancel failed", own.payment.id, error);

    return fail("Card payment is temporarily unavailable. Try again later.");
  }
}

export async function retryPaymentAction(input: z.infer<typeof paymentSchema>): Promise<ActionResult<{ url: string }>> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const own = await loadOwnPayment(parsed.data.paymentId);
  if (!own.ok) return own;
  const id = await retryPayment(own.payment);

  return id ? { ok: true, url: `/dashboard/pay/${id}` } : fail("This payment can no longer be repeated");
}
