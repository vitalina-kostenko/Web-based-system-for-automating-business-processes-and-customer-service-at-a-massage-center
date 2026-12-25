import { db, masterRates } from "@/shared/models";
import type { IRate } from "@/entities/payroll/lib/payroll.util";

export async function listRates(): Promise<IRate[]> {
  return db.select().from(masterRates);
}

export async function saveRate(rate: IRate) {
  await db
    .insert(masterRates)
    .values(rate)
    .onConflictDoUpdate({ target: [masterRates.masterId, masterRates.fromMonth], set: { percent: rate.percent } });
}
