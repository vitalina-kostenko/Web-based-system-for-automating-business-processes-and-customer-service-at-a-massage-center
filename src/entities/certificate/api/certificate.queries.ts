import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { createGiftCode, hashGiftCode } from "@/entities/certificate/lib/gift-code.util";
import { db, giftCertificates, type DbExecutor } from "@/shared/models";
import { decryptField, encryptField } from "@/shared/services/crypto/field-crypto.util";
import type { GiftDesign } from "@/shared/constants/gift.constants";

// interface
export type CertificateRow = typeof giftCertificates.$inferSelect;
export interface INewCertificate { buyerId: string; amount: number; recipient?: string; message?: string; design: GiftDesign }

const reveal = (row: CertificateRow) => ({
  ...row,
  code: decryptField(row.code, "certificate.code") ?? "",
  recipient: decryptField(row.recipient, "certificate.text") ?? "",
  message: decryptField(row.message, "certificate.text") ?? "",
});

export async function createCertificate(tx: DbExecutor, input: INewCertificate) {
  const id = randomUUID();
  const code = createGiftCode();

  await tx.insert(giftCertificates).values({
    id,
    buyerId: input.buyerId,
    amount: input.amount,
    design: input.design,
    codeHash: hashGiftCode(code),
    code: encryptField(code, "certificate.code")!,
    recipient: encryptField(input.recipient || null, "certificate.text"),
    message: encryptField(input.message || null, "certificate.text"),
  });

  return id;
}

export async function moveCertificate(tx: DbExecutor, id: string, status: "active" | "cancelled") {
  const [row] = await tx
    .update(giftCertificates)
    .set({ status })
    .where(and(eq(giftCertificates.id, id), eq(giftCertificates.status, "awaiting_payment")))
    .returning({ id: giftCertificates.id });

  return Boolean(row);
}

export async function claimCertificate(tx: DbExecutor, code: string, userId: string) {
  const [row] = await tx
    .update(giftCertificates)
    .set({ status: "redeemed", redeemedBy: userId, redeemedAt: new Date() })
    .where(and(eq(giftCertificates.codeHash, hashGiftCode(code)), eq(giftCertificates.status, "active")))
    .returning();

  return row ?? null;
}

export async function listBoughtCertificates(buyerId: string) {
  const rows = await db
    .select()
    .from(giftCertificates)
    .where(and(eq(giftCertificates.buyerId, buyerId), inArray(giftCertificates.status, ["active", "redeemed"])))
    .orderBy(desc(giftCertificates.createdAt));

  return rows.map(reveal);
}

export async function getBoughtCertificate(id: string, buyerId: string) {
  return (await listBoughtCertificates(buyerId)).find((row) => row.id === id) ?? null;
}
