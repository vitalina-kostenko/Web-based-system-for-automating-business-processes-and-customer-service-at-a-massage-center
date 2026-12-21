"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireUser } from "@/shared/services/auth/session.service";
import { notify } from "@/entities/notification";
import { getPreferredLocationId, listLocations } from "@/entities/location";
import { getOrder, MAX_ORDER_QTY, updatePartner, updateProduct } from "@/entities/shop";
import { audit } from "@/shared/services/audit/audit.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { advanceOrder, cancelOrder, claimGift, placeOrder, type ShopResult } from "@/features/shop/api/shop.service";
import type { ActionResult } from "@/shared/interfaces";

// interface
type ShopActionResult = ActionResult<{ message?: string }>;

const buySchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(MAX_ORDER_QTY),
  method: z.enum(["wallet", "card"]),
});

async function pickupLocation(userId: string) {
  return (await getPreferredLocationId(userId)) ?? (await listLocations())[0]?.id ?? null;
}

async function limited(userId: string) {
  const limit = await rateLimit(`shop:${userId}`, 15, 60);

  return limit.allowed ? null : limitMessage(limit);
}

export async function buyProductAction(input: z.infer<typeof buySchema>): Promise<ShopResult> {
  const user = await requireUser();
  const blocked = await limited(user.id);
  if (blocked) return { ok: false, error: blocked };
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Quantity from 1 to ${MAX_ORDER_QTY}` };
  const result = await placeOrder(user.id, { ...parsed.data, pickupLocationId: await pickupLocation(user.id) });

  if (result.ok && !result.redirect) {
    await notify(user.id, "Order placed", "Paid from your wallet. Pick it up at the centre during your visit, we will let you know when it is ready.", {
      link: "/dashboard/shop",
      linkLabel: "My orders",
    });
  }

  revalidatePath("/dashboard", "layout");

  return result;
}

export async function claimGiftAction(input: { milestone: number; productId: string }): Promise<ShopResult> {
  const user = await requireUser();
  const blocked = await limited(user.id);
  if (blocked) return { ok: false, error: blocked };
  const result = await claimGift(user.id, { ...input, pickupLocationId: await pickupLocation(user.id) });
  if (result.ok) await notify(user.id, "Gift claimed", "Pick it up at the centre during your next visit.");
  revalidatePath("/dashboard", "layout");

  return result;
}

export async function cancelOrderAction(input: { orderId: string }): Promise<ShopResult> {
  const user = await requireUser();
  const result = await cancelOrder(user.id, input.orderId);

  if (result.ok) {
    await notify(user.id, "Order cancelled", "If the order was paid from your wallet, the money has already been returned to your wallet.", {
      link: "/dashboard/wallet",
      linkLabel: "Open wallet",
    });
  }

  revalidatePath("/dashboard", "layout");

  return result;
}

export async function advanceOrderAction(input: { orderId: string; to: "ready" | "completed" }): Promise<ShopActionResult> {
  const admin = await requireAdmin();
  const moved = await advanceOrder({ id: admin.id, name: admin.name, role: admin.role }, input.orderId, input.to);
  if (!moved) return { ok: false, error: "The status has already changed" };

  if (input.to === "ready") {
    const order = await getOrder(input.orderId);
    if (order) await notify(order.userId, "The order is ready for pickup", "Pick it up at the centre's reception.");
  }

  revalidatePath("/dashboard/admin/shop");

  return { ok: true };
}

const productSchema = z.object({
  id: z.string().min(1),
  price: z.number().int().min(0).max(100_000),
  stock: z.number().int().min(0).max(10_000),
  partnerUrl: z.union([z.literal(""), z.string().url().startsWith("https://")]),
  active: z.boolean(),
  giftable: z.boolean(),
  usedInSessions: z.boolean(),
});

export async function updateProductAction(input: z.infer<typeof productSchema>): Promise<ShopActionResult> {
  const admin = await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the price, stock and link (https:// only)" };
  const { id, ...patch } = parsed.data;
  await updateProduct(id, patch);
  await audit({ id: admin.id, name: admin.name, role: admin.role }, "shop.product", { type: "product", id }, patch);
  revalidatePath("/", "layout");

  return { ok: true, message: "Saved" };
}

const partnerSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  website: z.union([z.literal(""), z.string().url().startsWith("https://")]),
  description: z.string().trim().max(400),
  isOfficial: z.boolean(),
});

export async function updatePartnerAction(input: z.infer<typeof partnerSchema>): Promise<ShopActionResult> {
  const admin = await requireAdmin();
  const parsed = partnerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Name 2–80 characters, website only https://" };
  const { id, ...patch } = parsed.data;
  await updatePartner(id, patch);
  await audit({ id: admin.id, name: admin.name, role: admin.role }, "shop.partner", { type: "partner", id }, { isOfficial: patch.isOfficial });
  revalidatePath("/", "layout");

  return { ok: true, message: "Saved" };
}
