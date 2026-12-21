import { eq } from "drizzle-orm";
import { dashboardLayouts, db } from "@/shared/models";
import type { ILayout } from "@/entities/dashboard-layout/lib/layout.util";

export async function getLayout(userId: string): Promise<ILayout | null> {
  const [row] = await db.select().from(dashboardLayouts).where(eq(dashboardLayouts.userId, userId));

  return row?.layout ?? null;
}

export async function saveLayout(userId: string, layout: ILayout) {
  await db
    .insert(dashboardLayouts)
    .values({ userId, layout })
    .onConflictDoUpdate({ target: dashboardLayouts.userId, set: { layout, updatedAt: new Date() } });
}

export async function resetLayout(userId: string) {
  await db.delete(dashboardLayouts).where(eq(dashboardLayouts.userId, userId));
}
