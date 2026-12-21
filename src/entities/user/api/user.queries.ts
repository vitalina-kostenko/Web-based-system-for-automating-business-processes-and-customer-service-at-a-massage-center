import { eq } from "drizzle-orm";
import { db, user } from "@/shared/models";
import { decryptField } from "@/shared/services/crypto/field-crypto.util";

export async function getUserProfile(userId: string) {
  const [row] = await db.select().from(user).where(eq(user.id, userId));
  if (!row) return null;

  return { ...row, phone: decryptField(row.phone, "user.phone") ?? "" };
}

export async function hasTwoFactor(userId: string) {
  const [row] = await db.select({ enabled: user.twoFactorEnabled }).from(user).where(eq(user.id, userId));

  return Boolean(row?.enabled);
}
