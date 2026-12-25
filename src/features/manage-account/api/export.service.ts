import { desc, eq } from "drizzle-orm";
import {
  appointments,
  clientPackages,
  clientRatings,
  conversations,
  clientPreferences,
  db,
  notifications,
  payments,
  reviews,
  subscriptions,
  user as userTable,
  walletTransactions,
} from "@/shared/models";
import { decryptField } from "@/shared/services/crypto/field-crypto.util";

export async function buildPersonalExport(userId: string) {
  const [profile] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
      role: userTable.role,
      emailVerified: userTable.emailVerified,
      twoFactorEnabled: userTable.twoFactorEnabled,
      createdAt: userTable.createdAt,
    })
    .from(userTable)
    .where(eq(userTable.id, userId));

  const [visits, wallet, packs, prefs, inbox, myReviews, myPayments, subs, ratingsAboutMe, chats] = await Promise.all([
    db.select().from(appointments).where(eq(appointments.userId, userId)).orderBy(desc(appointments.startsAt)),
    db.select().from(walletTransactions).where(eq(walletTransactions.userId, userId)).orderBy(desc(walletTransactions.createdAt)),
    db.select().from(clientPackages).where(eq(clientPackages.userId, userId)),
    db.select().from(clientPreferences).where(eq(clientPreferences.userId, userId)),
    db.select().from(notifications).where(eq(notifications.userId, userId)),
    db.select().from(reviews).where(eq(reviews.userId, userId)),
    db.select().from(payments).where(eq(payments.userId, userId)),
    db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
    db
      .select({
        appointmentId: clientRatings.appointmentId,
        punctuality: clientRatings.punctuality,
        politeness: clientRatings.politeness,
        followsAdvice: clientRatings.followsAdvice,
        tags: clientRatings.tags,
        createdAt: clientRatings.createdAt,
      })
      .from(clientRatings)
      .where(eq(clientRatings.clientId, userId)),
    db.select().from(conversations).where(eq(conversations.clientId, userId)),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: profile ? { ...profile, phone: decryptField(profile.phone, "user.phone") } : null,
    preferences: prefs[0] ?? null,
    appointments: visits.map((v) => ({ ...v, notes: decryptField(v.notes, "appointment.notes") })),
    wallet: wallet,
    packages: packs,
    payments: myPayments.map((payment) => Object.fromEntries(Object.entries(payment).filter(([name]) => name !== "seal"))),
    subscriptions: subs,
    notifications: inbox,
    reviews: myReviews,
    ratingsFromMasters: ratingsAboutMe,
    conversations: chats,
  };
}
