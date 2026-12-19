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
} from "@/shared/lib/db";
import { decryptField } from "@/shared/lib/crypto/field-crypto";

/**
 * Усі персональні дані користувача в одному JSON (право на доступ до своїх даних).
 * Зашифровані поля розшифровуються, службові секрети (паролі, токени, 2FA) не потрапляють.
 */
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
    profile: profile ? { ...profile, phone: decryptField(profile.phone) } : null,
    preferences: prefs[0] ?? null,
    appointments: visits.map((v) => ({ ...v, notes: decryptField(v.notes) })),
    wallet: wallet,
    packages: packs,
    payments: myPayments,
    subscriptions: subs,
    notifications: inbox,
    reviews: myReviews,
    // Оцінки, які вам поставили майстри (закон дає право їх бачити).
    ratingsFromMasters: ratingsAboutMe,
    conversations: chats,
  };
}
