import { asc, eq } from "drizzle-orm";
import { db, locations, user as userTable } from "@/shared/models";

export async function listLocations() {
  return db.select().from(locations).orderBy(asc(locations.sort));
}

export type LocationRow = Awaited<ReturnType<typeof listLocations>>[number];

export async function getPreferredLocationId(userId: string) {
  const [row] = await db.select({ id: userTable.preferredLocationId }).from(userTable).where(eq(userTable.id, userId));

  return row?.id ?? null;
}

export async function setPreferredLocation(userId: string, locationId: string) {
  await db.update(userTable).set({ preferredLocationId: locationId }).where(eq(userTable.id, userId));
}
