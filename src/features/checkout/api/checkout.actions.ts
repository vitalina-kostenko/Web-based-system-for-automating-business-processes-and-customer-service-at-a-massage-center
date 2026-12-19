"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPayment } from "@/entities/payment";
import { requireUser } from "@/shared/lib/auth/session.service";
import { returnPathByPurpose, settlePayment } from "./settle.service";

const schema = z.object({ paymentId: z.string().min(1), outcome: z.enum(["paid", "failed", "cancelled"]) });

/** Кнопки сторінки-симуляції. Працює лише в тестовому режимі й лише для власника платежу. */
export async function mockPayAction(input: z.infer<typeof schema>) {
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Некоректний запит" };
  const payment = await getPayment(parsed.data.paymentId);
  if (!payment || payment.userId !== user.id) return { ok: false as const, error: "Платіж не знайдено" };
  if (payment.provider !== "mock") return { ok: false as const, error: "Цей платіж обробляє банк" };
  await settlePayment(payment.id, parsed.data.outcome);
  revalidatePath("/dashboard", "layout");
  return { ok: true as const, next: returnPathByPurpose[payment.purpose] };
}
