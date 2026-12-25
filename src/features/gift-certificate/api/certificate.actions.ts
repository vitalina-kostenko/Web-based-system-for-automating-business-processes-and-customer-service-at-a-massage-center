"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notify } from "@/entities/notification";
import { canPayByCard } from "@/entities/payment";
import { orderCertificate, redeemCertificate } from "@/features/gift-certificate/api/certificate.service";
import { GIFT_DESIGNS, GIFT_MAX, GIFT_MESSAGE_MAX, GIFT_MIN, GIFT_RECIPIENT_MAX } from "@/shared/constants/gift.constants";
import { requireUser } from "@/shared/services/auth/session.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

const buySchema = z.object({
  amount: z.number().int().min(GIFT_MIN).max(GIFT_MAX),
  recipient: z.string().trim().max(GIFT_RECIPIENT_MAX),
  message: z.string().trim().max(GIFT_MESSAGE_MAX),
  design: z.enum(GIFT_DESIGNS),
});

export async function buyCertificateAction(input: z.infer<typeof buySchema>): Promise<ActionResult<{ redirect: string }>> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the certificate amount and text" };
  if (!canPayByCard()) return { ok: false, error: "Card payment is temporarily unavailable. Try again later." };
  const { paymentId } = await orderCertificate({ buyerId: user.id, ...parsed.data });

  return { ok: true, redirect: `/dashboard/pay/${paymentId}` };
}

export async function redeemCertificateAction(input: { code: string }): Promise<ActionResult<{ amount: number }>> {
  const user = await requireUser();
  const limit = await rateLimit(`gift-code:${user.id}`, 8, 600);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = z.string().trim().min(1).max(40).safeParse(input.code);
  const row = parsed.success ? await redeemCertificate(user, parsed.data) : null;
  if (!row) return { ok: false, error: "The code was not found or has already been used" };

  if (row.buyerId !== user.id) {
    await notify(row.buyerId, "Your gift was accepted", "The certificate you bought has been activated.", {
      link: "/dashboard/certificates",
      linkLabel: "My certificates",
      rows: [{ label: "Certificate amount", value: `${row.amount} ₴` }],
    }).catch(() => undefined);
  }

  revalidatePath("/dashboard", "layout");

  return { ok: true, amount: row.amount };
}
