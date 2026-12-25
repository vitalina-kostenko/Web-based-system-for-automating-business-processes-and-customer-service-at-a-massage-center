import { eq } from "drizzle-orm";
import { claimReferral } from "@/entities/referral";
import { addEntry, lockWallet } from "@/entities/wallet";
import { REFERRAL_BONUS, REFERRAL_MIN_PRICE } from "@/shared/constants/gift.constants";
import { user, type DbExecutor } from "@/shared/models";
import { audit } from "@/shared/services/audit/audit.service";

export async function rewardReferral(tx: DbExecutor, invitedId: string, price: number): Promise<{ inviterId: string | null } | null> {
  if (price < REFERRAL_MIN_PRICE) return null;
  const referral = await claimReferral(tx, invitedId);
  if (!referral) return null;
  await addEntry(tx, { userId: invitedId, amount: REFERRAL_BONUS, kind: "bonus", description: "Bonus for your first visit by invitation" });
  const [inviter] = await tx.select({ id: user.id }).from(user).where(eq(user.id, referral.inviterId));

  if (inviter) {
    await lockWallet(tx, inviter.id);
    await addEntry(tx, { userId: inviter.id, amount: REFERRAL_BONUS, kind: "bonus", description: "Bonus for an invited friend" });
  }

  await audit({ id: invitedId }, "referral.rewarded", { type: "user", id: inviter?.id ?? null }, { bonus: REFERRAL_BONUS }, tx);

  return { inviterId: inviter?.id ?? null };
}
