import { claimCertificate, createCertificate, normalizeGiftCode, type CertificateRow, type INewCertificate } from "@/entities/certificate";
import { createPayment } from "@/entities/payment";
import { addEntry, lockWallet } from "@/entities/wallet";
import { db } from "@/shared/models";
import { audit, type AuditActor } from "@/shared/services/audit/audit.service";

export async function orderCertificate(input: INewCertificate) {
  return db.transaction(async (tx) => {
    const id = await createCertificate(tx, input);
    const paymentId = await createPayment({ userId: input.buyerId, purpose: "certificate", amount: input.amount, refId: id }, tx);

    return { id, paymentId };
  });
}

export async function redeemCertificate(user: NonNullable<AuditActor> & { id: string }, input: string): Promise<CertificateRow | null> {
  const code = normalizeGiftCode(input);
  if (!code) return null;

  return db.transaction(async (tx) => {
    await lockWallet(tx, user.id);
    const row = await claimCertificate(tx, code, user.id);
    if (!row) return null;
    await addEntry(tx, { userId: user.id, amount: row.amount, kind: "topup", description: "Gift certificate" });
    await audit(user, "certificate.redeemed", { type: "certificate", id: row.id }, { amount: row.amount }, tx);

    return row;
  });
}
