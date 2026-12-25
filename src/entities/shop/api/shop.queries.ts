import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { db, locations, orderItems, orders, partners, products, user, type DbExecutor } from "@/shared/models";
import type { OrderStatus, ProductCategory } from "@/entities/shop/lib/shop.util";

export type ProductRow = typeof products.$inferSelect;
export type PartnerRow = typeof partners.$inferSelect;

export async function listPartners(opts: { officialOnly?: boolean } = {}) {
  const rows = await db.select().from(partners).orderBy(asc(partners.name));

  return opts.officialOnly ? rows.filter((p) => p.isOfficial) : rows;
}

export async function listProducts(opts: { category?: ProductCategory; usedOnly?: boolean; includeInactive?: boolean } = {}) {
  const where = [
    opts.includeInactive ? undefined : eq(products.active, true),
    opts.category ? eq(products.category, opts.category) : undefined,
    opts.usedOnly ? eq(products.usedInSessions, true) : undefined,
  ].filter(Boolean);

  return db
    .select({ product: products, partnerName: partners.name, partnerDemo: partners.demo })
    .from(products)
    .innerJoin(partners, eq(partners.id, products.partnerId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(products.category), asc(products.price));
}

export async function getProduct(id: string, executor: DbExecutor = db) {
  const [row] = await executor.select().from(products).where(eq(products.id, id));

  return row ?? null;
}

export async function reserveStock(tx: DbExecutor, productId: string, quantity: number) {
  const rows = await tx
    .update(products)
    .set({ stock: sql`${products.stock} - ${quantity}` })
    .where(and(eq(products.id, productId), eq(products.active, true), gte(products.stock, quantity)))
    .returning({ id: products.id });

  return rows.length > 0;
}

export async function releaseStock(tx: DbExecutor, orderId: string) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));

  for (const item of items) {
    await tx.update(products).set({ stock: sql`${products.stock} + ${item.quantity}` }).where(eq(products.id, item.productId));
  }
}

export async function insertOrder(
  tx: DbExecutor,
  input: {
    userId: string;
    status: OrderStatus;
    paidWith: "wallet" | "card" | "gift";
    items: { productId: string; quantity: number; price: number }[];
    pickupLocationId?: string | null;
    giftMilestone?: number | null;
  },
) {
  const id = randomUUID();
  const total = input.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  await tx.insert(orders).values({
    id,
    userId: input.userId,
    status: input.status,
    paidWith: input.paidWith,
    total,
    pickupLocationId: input.pickupLocationId ?? null,
    giftMilestone: input.giftMilestone ?? null,
  });

  await tx.insert(orderItems).values(input.items.map((i) => ({ orderId: id, ...i })));

  return { id, total };
}

export async function getOrder(id: string, executor: DbExecutor = db) {
  const [row] = await executor.select().from(orders).where(eq(orders.id, id));

  return row ?? null;
}

export async function countUnpaidOrders(userId: string, executor: DbExecutor = db) {
  const [row] = await executor.select({ total: count() }).from(orders).where(and(eq(orders.userId, userId), eq(orders.status, "awaiting_payment")));

  return row?.total ?? 0;
}

export async function moveOrder(tx: DbExecutor, id: string, from: OrderStatus[], to: OrderStatus) {
  const rows = await tx
    .update(orders)
    .set({ status: to })
    .where(and(eq(orders.id, id), inArray(orders.status, from)))
    .returning();

  return rows[0] ?? null;
}

async function withItems<T extends { id: string }>(rows: T[]) {
  if (!rows.length) return [];

  const items = await db
    .select({ orderId: orderItems.orderId, quantity: orderItems.quantity, price: orderItems.price, name: products.name })
    .from(orderItems)
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(inArray(orderItems.orderId, rows.map((r) => r.id)));

  return rows.map((r) => ({ ...r, items: items.filter((i) => i.orderId === r.id) }));
}

export async function listOrders(userId: string) {
  const rows = await db
    .select({ order: orders, city: locations.city })
    .from(orders)
    .leftJoin(locations, eq(locations.id, orders.pickupLocationId))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));

  return withItems(rows.map((r) => ({ ...r.order, city: r.city })));
}

export async function listAllOrders(limit = 50) {
  const rows = await db
    .select({ order: orders, city: locations.city, client: user.name })
    .from(orders)
    .leftJoin(locations, eq(locations.id, orders.pickupLocationId))
    .leftJoin(user, eq(user.id, orders.userId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  return withItems(rows.map((r) => ({ ...r.order, city: r.city, client: r.client ?? "Deleted account" })));
}

export async function claimedGiftMilestones(userId: string, executor: DbExecutor = db) {
  const rows = await executor
    .select({ m: orders.giftMilestone })
    .from(orders)
    .where(and(eq(orders.userId, userId), isNotNull(orders.giftMilestone)));

  return rows.map((r) => r.m as number);
}

export async function updateProduct(id: string, patch: Partial<Pick<ProductRow, "price" | "stock" | "partnerUrl" | "active" | "giftable" | "usedInSessions">>) {
  await db.update(products).set(patch).where(eq(products.id, id));
}

export async function updatePartner(id: string, patch: Partial<Pick<PartnerRow, "name" | "website" | "description" | "isOfficial">>) {
  await db.update(partners).set(patch).where(eq(partners.id, id));
}
