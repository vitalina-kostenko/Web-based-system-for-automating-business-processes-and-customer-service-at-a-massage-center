"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, subscriptions } from "@/shared/lib/db";
import { requireUser } from "@/shared/lib/auth/session.service";
import { getPackage, grantPackage } from "@/entities/package";
import { createPayment } from "@/entities/payment";
import { chargeWallet } from "@/entities/wallet";
import { limitMessage, rateLimit } from "@/shared/lib/rate-limit/rate-limit.service";
import { SUPPORT_DAYS, SUPPORT_PRICE, TOPUP_MAX, TOPUP_MIN } from "@/shared/config/wellness.config";

type Result = { ok: true; redirect?: string; message?: string } | { ok: false; error: string };
const DAY = 86_400_000;

const topupSchema = z.object({ amount: z.number().int().min(TOPUP_MIN).max(TOPUP_MAX) });

/** Поповнення гаманця: створюємо платіж і ведемо на сторінку оплати. */
export async function topUpAction(input: z.infer<typeof topupSchema>): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = topupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Сума від ${TOPUP_MIN} до ${TOPUP_MAX} ₴` };
  const id = await createPayment({ userId: user.id, purpose: "topup", amount: parsed.data.amount });
  return { ok: true, redirect: `/dashboard/pay/${id}` };
}

const buySchema = z.object({ packageId: z.string().min(1), method: z.enum(["wallet", "card"]) });

export async function buyPackageAction(input: z.infer<typeof buySchema>): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Оберіть пакет і спосіб оплати" };
  const pkg = await getPackage(parsed.data.packageId);
  if (!pkg || !pkg.active) return { ok: false, error: "Пакет недоступний" };

  if (parsed.data.method === "card") {
    const id = await createPayment({ userId: user.id, purpose: "package", amount: pkg.price, refId: pkg.id });
    return { ok: true, redirect: `/dashboard/pay/${id}` };
  }
  const result = await db.transaction(async (tx) => {
    const charge = await chargeWallet(tx, {
      userId: user.id,
      amount: pkg.price,
      kind: "purchase",
      description: `Пакет «${pkg.name}»`,
    });
    if (!charge.ok) return charge;
    await grantPackage(tx, user.id, pkg.id);
    return { ok: true as const };
  });
  if (!result.ok) return result;
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Пакет «${pkg.name}» активовано` };
}

const supportSchema = z.object({ method: z.enum(["wallet", "card"]) });

/** Платна підтримка на 30 днів (після безкоштовних 3 днів). */
export async function buySupportAction(input: z.infer<typeof supportSchema>): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`pay:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = supportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Оберіть спосіб оплати" };
  if (parsed.data.method === "card") {
    const id = await createPayment({ userId: user.id, purpose: "support", amount: SUPPORT_PRICE });
    return { ok: true, redirect: `/dashboard/pay/${id}` };
  }
  const result = await db.transaction(async (tx) => {
    const charge = await chargeWallet(tx, {
      userId: user.id,
      amount: SUPPORT_PRICE,
      kind: "purchase",
      description: `Підтримка на ${SUPPORT_DAYS} днів`,
    });
    if (!charge.ok) return charge;
    await tx
      .insert(subscriptions)
      .values({ id: randomUUID(), userId: user.id, kind: "support", validUntil: new Date(Date.now() + SUPPORT_DAYS * DAY) });
    return { ok: true as const };
  });
  if (!result.ok) return result;
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Підтримку подовжено" };
}
