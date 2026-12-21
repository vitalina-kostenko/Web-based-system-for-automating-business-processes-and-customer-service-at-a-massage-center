import { db } from "@/shared/models";
import { cancelClientPackage } from "@/entities/package";
import { addEntry, lockWallet } from "@/entities/wallet";
import { audit } from "@/shared/services/audit/audit.service";

export async function cancelPackageWithRefund(userId: string, clientPackageId: string) {
  return db.transaction(async (tx) => {
    await lockWallet(tx, userId);
    const outcome = await cancelClientPackage(tx, userId, clientPackageId);
    if (!outcome) return null;

    if (outcome.refund > 0) {
      await addEntry(tx, { userId, amount: outcome.refund, kind: "refund", description: `Refund for the “${outcome.name}” package` });
    }

    await audit({ id: userId }, "package.cancelled", { type: "package", id: clientPackageId }, { refund: outcome.refund }, tx);

    return outcome;
  });
}
