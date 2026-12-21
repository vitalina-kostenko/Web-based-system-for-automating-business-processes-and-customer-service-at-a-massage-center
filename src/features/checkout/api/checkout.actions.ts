"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPayment } from "@/entities/payment";
import { requireUser } from "@/shared/services/auth/session.service";
import { RETURN_PATH_BY_PURPOSE, settlePayment } from "@/features/checkout/api/settle.service";

const schema = z.object({ paymentId: z.string().min(1), outcome: z.enum(["paid", "failed", "cancelled"]) });

export async function mockPayAction(input: z.infer<typeof schema>) {
  const limited = await actionLimit("mockPayAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid request" };
  const payment = await getPayment(parsed.data.paymentId);
  if (!payment || payment.userId !== user.id) return { ok: false as const, error: "Payment not found" };
  if (payment.provider !== "mock") return { ok: false as const, error: "This payment is being processed by the bank" };
  await settlePayment(payment.id, parsed.data.outcome);
  revalidatePath("/dashboard", "layout");

  return { ok: true as const, next: RETURN_PATH_BY_PURPOSE[payment.purpose], purpose: payment.purpose, amount: payment.amount };
}
