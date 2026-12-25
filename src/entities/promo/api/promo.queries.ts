import { desc, eq, isNotNull, sql } from "drizzle-orm";
import { appointments, db, promoCodes, services, type DbExecutor } from "@/shared/models";

export async function findPromoByCode(code: string) {
  const [promo] = await db.select().from(promoCodes).where(eq(promoCodes.code, code.trim().toUpperCase()));

  return promo;
}

export async function listPromoCodes() {
  return db.select().from(promoCodes).orderBy(desc(promoCodes.createdAt));
}

// interface
export interface IPromoUsage {
  code: string;
  uses: number;
  people: number;
  saved: number;
  revenue: number;
  lastUsedAt: Date | null;
}

export interface IPromoUse {
  id: string;
  code: string;
  clientName: string;
  serviceName: string;
  saved: number;
  status: string;
  usedAt: Date;
}

const NOT_LOST = sql`${appointments.status} not in ('cancelled', 'no_show')`;

export async function promoUsageByCode(): Promise<IPromoUsage[]> {
  const rows = await db
    .select({
      code: appointments.promoCode,
      uses: sql<number>`count(*)::int`,
      people: sql<number>`count(distinct ${appointments.userId})::int`,
      saved: sql<number>`coalesce(sum(${appointments.promoDiscount}) filter (where ${NOT_LOST}), 0)::int`,
      revenue: sql<number>`coalesce(sum(${appointments.price}) filter (where ${NOT_LOST}), 0)::int`,
      lastUsedAt: sql<Date | null>`max(${appointments.createdAt})`.mapWith(appointments.createdAt),
    })
    .from(appointments)
    .where(isNotNull(appointments.promoCode))
    .groupBy(appointments.promoCode);

  return rows.map((row) => ({ ...row, code: row.code ?? "", lastUsedAt: row.lastUsedAt ?? null }));
}

export async function promoUsageTotals() {
  const [row] = await db
    .select({
      uses: sql<number>`count(*)::int`,
      people: sql<number>`count(distinct ${appointments.userId})::int`,
      saved: sql<number>`coalesce(sum(${appointments.promoDiscount}) filter (where ${NOT_LOST}), 0)::int`,
      revenue: sql<number>`coalesce(sum(${appointments.price}) filter (where ${NOT_LOST}), 0)::int`,
    })
    .from(appointments)
    .where(isNotNull(appointments.promoCode));

  return row;
}

export async function recentPromoUses(limit = 8): Promise<IPromoUse[]> {
  const rows = await db
    .select({
      id: appointments.id,
      code: appointments.promoCode,
      clientName: appointments.clientName,
      serviceName: services.name,
      saved: appointments.promoDiscount,
      status: appointments.status,
      usedAt: appointments.createdAt,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(isNotNull(appointments.promoCode))
    .orderBy(desc(appointments.createdAt))
    .limit(limit);

  return rows.map((row) => ({ ...row, code: row.code ?? "" }));
}

export async function releasePromo(tx: DbExecutor, code: string | null) {
  if (!code) return;
  await tx.update(promoCodes).set({ usedCount: sql`greatest(${promoCodes.usedCount} - 1, 0)` }).where(eq(promoCodes.code, code));
}
