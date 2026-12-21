"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, subscriptions } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import { getPackage, grantPackage } from "@/entities/package";
import { cancelPackageWithRefund } from "@/features/purchase/api/cancel-package.service";
import { notify } from "@/entities/notification";
import { createPayment } from "@/entities/payment";
import { chargeWallet } from "@/entities/wallet";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { SUPPORT_DAYS, SUPPORT_PRICE, TOPUP_MAX, TOPUP_MIN } from "@/shared/constants/wellness.constants";
import type { ActionResult } from "@/shared/interfaces";

// interface
type PurchaseResult = ActionResult<{ redirect?: string; message?: string }>;

const DAY = 86_400_000;

const topupSchema = z.object({ amount: z.number().int().min(TOPUP_MIN).max(TOPUP_MAX) });

export async function topUpAction(input: z.infer<typeof topupSchema>): Promise<PurchaseResult> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = topupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Amount from ${TOPUP_MIN} to ${TOPUP_MAX} ₴` };
  const id = await createPayment({ userId: user.id, purpose: "topup", amount: parsed.data.amount });

  return { ok: true, redirect: `/dashboard/pay/${id}` };
}

const buySchema = z.object({ packageId: z.string().min(1), method: z.enum(["wallet", "card"]) });

export async function buyPackageAction(input: z.infer<typeof buySchema>): Promise<PurchaseResult> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a package and a payment method" };
  const pkg = await getPackage(parsed.data.packageId);
  if (!pkg || !pkg.active) return { ok: false, error: "The package is unavailable" };

  if (parsed.data.method === "card") {
    const id = await createPayment({ userId: user.id, purpose: "package", amount: pkg.price, refId: pkg.id });

    return { ok: true, redirect: `/dashboard/pay/${id}` };
  }

  const result = await db.transaction(async (tx) => {
    const charge = await chargeWallet(tx, {
      userId: user.id,
      amount: pkg.price,
      kind: "purchase",
      description: `Package "${pkg.name}"`,
    });

    if (!charge.ok) return charge;
    await grantPackage(tx, user.id, pkg.id);

    return { ok: true as const };
  });

  if (!result.ok) return result;

  await notify(user.id, `Package "${pkg.name}" activated`, "Thank you for your purchase! The sessions are already available for booking.", {
    link: "/dashboard/wallet",
    linkLabel: "My packages",
    rows: [
      { label: "Package", value: pkg.name },
      { label: "Paid from wallet", value: `${pkg.price} ₴` },
      { label: "Valid for (days)", value: String(pkg.validDays) },
    ],
  });

  revalidatePath("/dashboard", "layout");

  return { ok: true, message: `Package "${pkg.name}" activated` };
}

const supportSchema = z.object({ method: z.enum(["wallet", "card"]) });

export async function buySupportAction(input: z.infer<typeof supportSchema>): Promise<PurchaseResult> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = supportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a payment method" };

  if (parsed.data.method === "card") {
    const id = await createPayment({ userId: user.id, purpose: "support", amount: SUPPORT_PRICE });

    return { ok: true, redirect: `/dashboard/pay/${id}` };
  }

  const result = await db.transaction(async (tx) => {
    const charge = await chargeWallet(tx, {
      userId: user.id,
      amount: SUPPORT_PRICE,
      kind: "purchase",
      description: `Support for ${SUPPORT_DAYS} days`,
    });

    if (!charge.ok) return charge;

    await tx
      .insert(subscriptions)
      .values({ id: randomUUID(), userId: user.id, kind: "support", validUntil: new Date(Date.now() + SUPPORT_DAYS * DAY) });

    return { ok: true as const };
  });

  if (!result.ok) return result;

  await notify(user.id, "Support extended", `Support chat stays open for ${SUPPORT_DAYS} more days.`, {
    link: "/dashboard/messages",
    linkLabel: "Open chat",
    rows: [{ label: "Paid from wallet", value: `${SUPPORT_PRICE} ₴` }],
  });

  revalidatePath("/dashboard", "layout");

  return { ok: true, message: "Support extended" };
}

const cancelSchema = z.object({ clientPackageId: z.string().min(1) });

export async function cancelPackageAction(input: z.infer<typeof cancelSchema>): Promise<PurchaseResult> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = cancelSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a package" };
  const cancelled = await cancelPackageWithRefund(user.id, parsed.data.clientPackageId);
  if (!cancelled) return { ok: false, error: "The package is already cancelled or has expired" };
  const summary = `Used ${cancelled.usedSessions} of ${cancelled.totalSessions} sessions. ${cancelled.refund} ₴ was returned to your wallet. Refund terms are described in the privacy policy, section 11.`;

  await notify(user.id, `Package “${cancelled.name}” cancelled`, summary, {
    link: "/privacy#refunds",
    linkLabel: "Refund terms",
    rows: [
      { label: "Package", value: cancelled.name },
      { label: "Sessions used", value: `${cancelled.usedSessions} of ${cancelled.totalSessions}` },
      { label: "Refunded to wallet", value: `${cancelled.refund} ₴` },
    ],
  });

  revalidatePath("/dashboard", "layout");

  return { ok: true, message: `Package cancelled, ${cancelled.refund} ₴ refunded` };
}
