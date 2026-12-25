import { and, count, eq, isNotNull, isNull } from "drizzle-orm";
import { db, referralCodes, referrals, type DbExecutor } from "@/shared/models";
import { randomCode } from "@/shared/utils/short-code.util";

export async function getReferralCode(userId: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const [row] = await db.select({ code: referralCodes.code }).from(referralCodes).where(eq(referralCodes.userId, userId));
    if (row) return row.code;
    await db.insert(referralCodes).values({ userId, code: randomCode(8) }).onConflictDoNothing();
  }

  return null;
}

export async function getReferralStats(inviterId: string) {
  const [[all], [rewarded]] = await Promise.all([
    db.select({ total: count() }).from(referrals).where(eq(referrals.inviterId, inviterId)),
    db.select({ total: count() }).from(referrals).where(and(eq(referrals.inviterId, inviterId), isNotNull(referrals.rewardedAt))),
  ]);

  return { invited: all?.total ?? 0, rewarded: rewarded?.total ?? 0 };
}

export async function claimReferral(tx: DbExecutor, invitedId: string) {
  const [row] = await tx
    .update(referrals)
    .set({ rewardedAt: new Date() })
    .where(and(eq(referrals.invitedId, invitedId), isNull(referrals.rewardedAt)))
    .returning();

  return row ?? null;
}
