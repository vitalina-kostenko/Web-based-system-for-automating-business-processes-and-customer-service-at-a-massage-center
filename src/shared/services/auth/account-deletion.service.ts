import { and, eq, gt, inArray, isNotNull, lt, ne, sql } from "drizzle-orm";
import {
  appointments,
  clientPackageCredits,
  clientPackages,
  clientPreferences,
  clientRatings,
  conversations,
  db,
  giftCertificates,
  notifications,
  orderItems,
  orders,
  payments,
  products,
  promoCodes,
  referralCodes,
  referrals,
  reviews,
  telegramLinks,
  telegramLinkTokens,
  visitNotes,
  waitlist,
  walletTransactions,
  type DbExecutor,
} from "@/shared/models";

// constant
const REASONS = {
  money: "There is money left in your wallet. Spend it or contact the centre, then the account can be deleted.",
  debt: "There is a debt in your wallet. Pay it off, then the account can be deleted.",
  visit: "You have an upcoming paid visit. Attend or cancel it, then the account can be deleted.",
  package: "You have a package with unused sessions. Use or cancel it, then the account can be deleted.",
  order: "You have a paid shop order. Pick it up or cancel it, then the account can be deleted.",
  payment: "A payment is still being processed. Try again in an hour.",
};

const OPEN_VISIT = ["pending", "confirmed"] as const;

export class DeletionRefused extends Error {}

export async function deletionBlock(userId: string, executor: DbExecutor = db): Promise<string | null> {
  const now = new Date();

  const [wallet] = await executor
    .select({ total: sql<string>`coalesce(sum(${walletTransactions.amount}), 0)` })
    .from(walletTransactions)
    .where(eq(walletTransactions.userId, userId));

  const balance = Number(wallet?.total ?? 0);
  if (balance > 0) return REASONS.money;
  if (balance < 0) return REASONS.debt;

  const [visit] = await executor
    .select({ id: appointments.id })
    .from(appointments)
    .where(and(eq(appointments.userId, userId), inArray(appointments.status, OPEN_VISIT), eq(appointments.paymentStatus, "paid"), gt(appointments.price, 0), gt(appointments.startsAt, now)))
    .limit(1);

  if (visit) return REASONS.visit;

  const [credit] = await executor
    .select({ id: clientPackages.id })
    .from(clientPackages)
    .innerJoin(clientPackageCredits, eq(clientPackageCredits.clientPackageId, clientPackages.id))
    .where(and(eq(clientPackages.userId, userId), gt(clientPackages.expiresAt, now), lt(clientPackageCredits.used, clientPackageCredits.total)))
    .limit(1);

  if (credit) return REASONS.package;

  const [order] = await executor
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.userId, userId), inArray(orders.status, ["paid", "ready"]), ne(orders.paidWith, "gift"), gt(orders.total, 0)))
    .limit(1);

  if (order) return REASONS.order;

  const [payment] = await executor
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.userId, userId), eq(payments.status, "pending"), isNotNull(payments.pageUrl)))
    .limit(1);

  return payment ? REASONS.payment : null;
}

async function cancelUnpaidOrders(tx: DbExecutor, userId: string) {
  const cancelled = await tx
    .update(orders)
    .set({ status: "cancelled" })
    .where(and(eq(orders.userId, userId), eq(orders.status, "awaiting_payment")))
    .returning({ id: orders.id });

  if (!cancelled.length) return;
  const items = await tx.select().from(orderItems).where(inArray(orderItems.orderId, cancelled.map((order) => order.id)));

  for (const item of items) {
    await tx.update(products).set({ stock: sql`${products.stock} + ${item.quantity}` }).where(eq(products.id, item.productId));
  }
}

export async function eraseAccountData(userId: string) {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"wallet:" + userId}))`);
    const reason = await deletionBlock(userId, tx);
    if (reason) throw new DeletionRefused(reason);

    const cancelled = await tx
      .update(appointments)
      .set({ status: "cancelled", cancelledAt: new Date() })
      .where(and(eq(appointments.userId, userId), gt(appointments.startsAt, new Date()), inArray(appointments.status, OPEN_VISIT)))
      .returning({ promoCode: appointments.promoCode });

    for (const { promoCode } of cancelled) {
      if (promoCode) await tx.update(promoCodes).set({ usedCount: sql`greatest(${promoCodes.usedCount} - 1, 0)` }).where(eq(promoCodes.code, promoCode));
    }

    await tx
      .update(appointments)
      .set({ clientName: "Deleted client", clientEmail: `deleted-${userId}@calma.invalid`, notes: null })
      .where(eq(appointments.userId, userId));

    await cancelUnpaidOrders(tx, userId);
    await tx.update(payments).set({ status: "cancelled" }).where(and(eq(payments.userId, userId), eq(payments.status, "pending")));
    await tx.update(giftCertificates).set({ status: "cancelled" }).where(and(eq(giftCertificates.buyerId, userId), eq(giftCertificates.status, "awaiting_payment")));
    await tx.update(giftCertificates).set({ recipient: null, message: null }).where(eq(giftCertificates.buyerId, userId));
    await tx.delete(visitNotes).where(eq(visitNotes.clientId, userId));
    await tx.delete(referralCodes).where(eq(referralCodes.userId, userId));
    await tx.delete(referrals).where(eq(referrals.invitedId, userId));
    await tx.delete(clientPreferences).where(eq(clientPreferences.userId, userId));
    await tx.delete(notifications).where(eq(notifications.userId, userId));
    await tx.delete(waitlist).where(eq(waitlist.userId, userId));
    await tx.delete(reviews).where(eq(reviews.userId, userId));
    await tx.delete(clientRatings).where(eq(clientRatings.clientId, userId));
    await tx.delete(conversations).where(eq(conversations.clientId, userId));
    await tx.delete(telegramLinks).where(eq(telegramLinks.userId, userId));
    await tx.delete(telegramLinkTokens).where(eq(telegramLinkTokens.userId, userId));
  });
}
