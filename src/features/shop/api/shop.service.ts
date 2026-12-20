import { and, eq } from "drizzle-orm";
import { db, orders, products } from "@/shared/models";
import { createPayment } from "@/entities/payment";
import { addEntry, chargeWallet, lockWallet } from "@/entities/wallet";
import { givenMilestones } from "@/entities/habit";
import {
  canAdvance,
  cancelOutcome,
  claimedGiftMilestones,
  getOrder,
  getProduct,
  insertOrder,
  MAX_ORDER_QTY,
  moveOrder,
  pendingGifts,
  releaseStock,
  reserveStock,
  type OrderStatus,
} from "@/entities/shop";
import { audit } from "@/shared/services/audit/audit.service";
import type { ActionResult } from "@/shared/interfaces";

export type ShopResult = ActionResult<{ orderId: string; redirect?: string }>;

class Abort extends Error {}

const OUT_OF_STOCK = "Товар закінчився або недоступний";

export async function placeOrder(
  userId: string,
  input: { productId: string; quantity: number; method: "wallet" | "card"; pickupLocationId?: string | null },
): Promise<ShopResult> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > MAX_ORDER_QTY) {
    return { ok: false, error: `Кількість від 1 до ${MAX_ORDER_QTY}` };
  }
  const product = await getProduct(input.productId);
  if (!product || !product.active) return { ok: false, error: OUT_OF_STOCK };
  const items = [{ productId: product.id, quantity: input.quantity, price: product.price }];
  try {
    const order = await db.transaction(async (tx) => {
      if (!(await reserveStock(tx, product.id, input.quantity))) throw new Abort(OUT_OF_STOCK);
      const created = await insertOrder(tx, {
        userId,
        status: input.method === "wallet" ? "paid" : "awaiting_payment",
        paidWith: input.method,
        items,
        pickupLocationId: input.pickupLocationId,
      });
      if (input.method === "wallet") {
        const charge = await chargeWallet(tx, { userId, amount: created.total, kind: "purchase", description: `Магазин: ${product.name} ×${input.quantity}` });
        if (!charge.ok) throw new Abort(charge.error);
      }
      await audit({ id: userId }, "order.placed", { type: "order", id: created.id }, { total: created.total, method: input.method }, tx);
      return created;
    });
    if (input.method === "card") {
      const paymentId = await createPayment({ userId, purpose: "order", amount: order.total, refId: order.id });
      return { ok: true, orderId: order.id, redirect: `/dashboard/pay/${paymentId}` };
    }
    return { ok: true, orderId: order.id };
  } catch (error) {
    if (error instanceof Abort) return { ok: false, error: error.message };
    throw error;
  }
}

export async function claimGift(userId: string, input: { milestone: number; productId: string; pickupLocationId?: string | null }): Promise<ShopResult> {
  const product = await getProduct(input.productId);
  if (!product || !product.active || !product.giftable) return { ok: false, error: "Цей товар не входить у подарунки" };
  const available = pendingGifts(await givenMilestones(userId), await claimedGiftMilestones(userId));
  if (!available.includes(input.milestone as (typeof available)[number])) return { ok: false, error: "Подарунок за цю віху вже отримано або ще не заслужено" };
  try {
    const order = await db.transaction(async (tx) => {
      if (!(await reserveStock(tx, product.id, 1))) throw new Abort(OUT_OF_STOCK);
      const created = await insertOrder(tx, {
        userId,
        status: "paid",
        paidWith: "gift",
        items: [{ productId: product.id, quantity: 1, price: 0 }],
        pickupLocationId: input.pickupLocationId,
        giftMilestone: input.milestone,
      });
      await audit({ id: userId }, "order.gift", { type: "order", id: created.id }, { milestone: input.milestone }, tx);
      return created;
    });
    return { ok: true, orderId: order.id };
  } catch (error) {
    if (error instanceof Abort) return { ok: false, error: error.message };
    if (String((error as { cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code) === "23505") {
      return { ok: false, error: "Подарунок за цю віху вже отримано" };
    }
    throw error;
  }
}

export async function cancelOrder(userId: string, orderId: string): Promise<ShopResult> {
  return db.transaction(async (tx) => {
    await lockWallet(tx, userId);
    const order = await getOrder(orderId, tx);
    if (!order || order.userId !== userId) return { ok: false, error: "Замовлення не знайдено" };
    const outcome = cancelOutcome(order.status, order.paidWith);
    if (!outcome.allowed) return { ok: false, error: "Це замовлення вже не можна скасувати" };
    const moved = await moveOrder(tx, order.id, [order.status], "cancelled");
    if (!moved) return { ok: false, error: "Статус замовлення змінився, оновіть сторінку" };
    await releaseStock(tx, order.id);
    if (outcome.refund) {
      await addEntry(tx, { userId, amount: order.total, kind: "refund", description: "Повернення: скасоване замовлення в магазині" });
    }
    await audit({ id: userId }, "order.cancelled", { type: "order", id: order.id }, { refund: outcome.refund ? order.total : 0 }, tx);
    return { ok: true, orderId: order.id };
  });
}

export async function advanceOrder(actor: { id: string; name: string; role: string }, orderId: string, to: OrderStatus) {
  const order = await getOrder(orderId);
  if (!order || !canAdvance(order.status, to)) return null;
  const moved = await db.transaction(async (tx) => {
    const row = await moveOrder(tx, orderId, [order.status], to);
    if (row) await audit(actor, "order.status", { type: "order", id: orderId }, { from: order.status, to }, tx);
    return row;
  });
  return moved;
}

export async function stockOf(productId: string) {
  const [row] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, productId));
  return row?.stock ?? 0;
}

export async function orderStatus(orderId: string, userId: string) {
  const [row] = await db.select({ status: orders.status }).from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return row?.status ?? null;
}
