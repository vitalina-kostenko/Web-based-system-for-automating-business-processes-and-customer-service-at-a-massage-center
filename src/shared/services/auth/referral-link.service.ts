import { eq } from "drizzle-orm";
import { db, referralCodes, referrals } from "@/shared/models";

export async function rememberReferral(invitedId: string, code: string | null) {
  if (!code || !/^[A-Z0-9]{8}$/.test(code)) return;

  try {
    const [owner] = await db.select({ userId: referralCodes.userId }).from(referralCodes).where(eq(referralCodes.code, code));
    if (owner && owner.userId !== invitedId) await db.insert(referrals).values({ invitedId, inviterId: owner.userId }).onConflictDoNothing();
  } catch (error) {
    console.error("[referral] not saved", error);
  }
}
