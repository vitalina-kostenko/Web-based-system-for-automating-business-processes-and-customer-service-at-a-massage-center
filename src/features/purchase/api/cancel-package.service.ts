import { db } from "@/shared/models";
import { cancelClientPackage } from "@/entities/package";
import { addEntry, lockWallet } from "@/entities/wallet";
import { audit } from "@/shared/services/audit/audit.service";

// service
// Cancels the package and puts the share of the unused sessions on the wallet in one transaction.
// Two parallel calls cannot both refund: the second one finds the package already expired and gets null.
export async function cancelPackageWithRefund(userId: string, clientPackageId: string) {
  return db.transaction(async (tx) => {
    await lockWallet(tx, userId);
    const outcome = await cancelClientPackage(tx, userId, clientPackageId);
    if (!outcome) return null;
    if (outcome.refund > 0) {
      await addEntry(tx, { userId, amount: outcome.refund, kind: "refund", description: `Повернення за пакет «${outcome.name}»` });
    }
    await audit({ id: userId }, "package.cancelled", { type: "package", id: clientPackageId }, { refund: outcome.refund }, tx);
    return outcome;
  });
}
