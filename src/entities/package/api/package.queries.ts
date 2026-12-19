import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import {
  clientPackageCredits,
  clientPackages,
  db,
  packageItems,
  packages,
  services,
  type DbExecutor,
} from "@/shared/lib/db";
import { packageSavings, type PackageItemView } from "../lib/package.util";

const DAY = 86_400_000;

export async function listPackages(onlyActive = true) {
  const [rows, items] = await Promise.all([
    db.select().from(packages).where(onlyActive ? eq(packages.active, true) : undefined).orderBy(asc(packages.sort)),
    db
      .select({
        packageId: packageItems.packageId,
        serviceId: packageItems.serviceId,
        quantity: packageItems.quantity,
        serviceName: services.name,
        unitPrice: services.price,
      })
      .from(packageItems)
      .innerJoin(services, eq(packageItems.serviceId, services.id)),
  ]);
  return rows.map((row) => {
    const own: PackageItemView[] = items.filter((item) => item.packageId === row.id);
    return { ...row, items: own, savings: packageSavings(own, row.price) };
  });
}

export type PackageView = Awaited<ReturnType<typeof listPackages>>[number];

export async function getPackage(id: string) {
  return (await listPackages(false)).find((p) => p.id === id) ?? null;
}

/** Видає клієнту куплений пакет: кредити на кожну процедуру. */
export async function grantPackage(tx: DbExecutor, userId: string, packageId: string) {
  const [pkg] = await tx.select().from(packages).where(eq(packages.id, packageId));
  if (!pkg) throw new Error("Package not found");
  const items = await tx.select().from(packageItems).where(eq(packageItems.packageId, packageId));
  const id = randomUUID();
  await tx.insert(clientPackages).values({ id, userId, packageId, expiresAt: new Date(Date.now() + pkg.validDays * DAY) });
  await tx
    .insert(clientPackageCredits)
    .values(items.map((item) => ({ clientPackageId: id, serviceId: item.serviceId, total: item.quantity })));
  return id;
}

/** Активні пакети клієнта із залишком сеансів. */
export async function listClientPackages(userId: string) {
  const rows = await db
    .select({
      id: clientPackages.id,
      name: packages.name,
      purchasedAt: clientPackages.purchasedAt,
      expiresAt: clientPackages.expiresAt,
      supportDays: packages.supportDays,
      includesPlan: packages.includesPlan,
      serviceId: clientPackageCredits.serviceId,
      serviceName: services.name,
      total: clientPackageCredits.total,
      used: clientPackageCredits.used,
    })
    .from(clientPackages)
    .innerJoin(packages, eq(clientPackages.packageId, packages.id))
    .innerJoin(clientPackageCredits, eq(clientPackageCredits.clientPackageId, clientPackages.id))
    .innerJoin(services, eq(clientPackageCredits.serviceId, services.id))
    .where(and(eq(clientPackages.userId, userId), gt(clientPackages.expiresAt, new Date())))
    .orderBy(asc(clientPackages.expiresAt));
  const map = new Map<string, { id: string; name: string; purchasedAt: Date; expiresAt: Date; supportDays: number; includesPlan: boolean; credits: { serviceId: string; serviceName: string; total: number; used: number }[] }>();
  for (const row of rows) {
    const entry = map.get(row.id) ?? { ...row, credits: [] };
    entry.credits.push({ serviceId: row.serviceId, serviceName: row.serviceName, total: row.total, used: row.used });
    map.set(row.id, entry);
  }
  return [...map.values()];
}

/** Скільки сеансів послуги клієнт може оплатити пакетом (для форми запису). */
export async function packageCreditsByService(userId: string) {
  const result: Record<string, number> = {};
  for (const pkg of await listClientPackages(userId)) {
    for (const credit of pkg.credits) result[credit.serviceId] = (result[credit.serviceId] ?? 0) + credit.total - credit.used;
  }
  return result;
}

/** Списує один сеанс із пакета, що закінчується найраніше. Повертає id пакета або null. */
export async function useCredit(tx: DbExecutor, userId: string, serviceId: string) {
  const [credit] = await tx
    .select({ clientPackageId: clientPackageCredits.clientPackageId })
    .from(clientPackageCredits)
    .innerJoin(clientPackages, eq(clientPackageCredits.clientPackageId, clientPackages.id))
    .where(
      and(
        eq(clientPackages.userId, userId),
        eq(clientPackageCredits.serviceId, serviceId),
        gt(clientPackages.expiresAt, new Date()),
        lt(clientPackageCredits.used, clientPackageCredits.total),
      ),
    )
    .orderBy(asc(clientPackages.expiresAt))
    .limit(1)
    .for("update");
  if (!credit) return null;
  await tx
    .update(clientPackageCredits)
    .set({ used: sql`${clientPackageCredits.used} + 1` })
    .where(and(eq(clientPackageCredits.clientPackageId, credit.clientPackageId), eq(clientPackageCredits.serviceId, serviceId)));
  return credit.clientPackageId;
}

/** Повертає сеанс у пакет (скасування запису). */
export async function returnCredit(tx: DbExecutor, clientPackageId: string, serviceId: string) {
  await tx
    .update(clientPackageCredits)
    .set({ used: sql`greatest(${clientPackageCredits.used} - 1, 0)` })
    .where(and(eq(clientPackageCredits.clientPackageId, clientPackageId), eq(clientPackageCredits.serviceId, serviceId)));
}

/** До якої дати клієнту доступна підтримка за пакетами. */
export async function packageSupportUntil(userId: string) {
  const [row] = await db
    .select({ until: sql<Date | null>`max(${clientPackages.purchasedAt} + make_interval(days => ${packages.supportDays}))` })
    .from(clientPackages)
    .innerJoin(packages, eq(clientPackages.packageId, packages.id))
    .where(eq(clientPackages.userId, userId));
  return row?.until ? new Date(row.until) : null;
}
