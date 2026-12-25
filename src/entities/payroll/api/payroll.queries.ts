import { and, eq, gte, lt } from "drizzle-orm";
import { appointments, db, masterRates, masters, services } from "@/shared/models";
import { fullPrice, type IPaidVisit, type IRate } from "@/entities/payroll/lib/payroll.util";

export async function listRates(): Promise<IRate[]> {
  return db.select().from(masterRates);
}

export async function listCompletedVisits(from: Date, to: Date): Promise<IPaidVisit[]> {
  const rows = await db
    .select({
      masterId: appointments.masterId,
      masterName: masters.name,
      startsAt: appointments.startsAt,
      price: appointments.price,
      discountPercent: appointments.discountPercent,
      promoDiscount: appointments.promoDiscount,
      servicePrice: services.price,
    })
    .from(appointments)
    .innerJoin(masters, eq(masters.id, appointments.masterId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(and(eq(appointments.status, "completed"), gte(appointments.startsAt, from), lt(appointments.startsAt, to)));

  return rows.map((row) => ({ masterId: row.masterId, masterName: row.masterName, startsAt: row.startsAt, price: row.price, fullPrice: fullPrice(row) }));
}

export async function saveRate(rate: IRate) {
  await db
    .insert(masterRates)
    .values(rate)
    .onConflictDoUpdate({ target: [masterRates.masterId, masterRates.fromMonth], set: { percent: rate.percent } });
}
