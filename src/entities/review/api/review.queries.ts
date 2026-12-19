import { avg, count, desc, eq, isNotNull } from "drizzle-orm";
import { db, masters, reviews } from "@/shared/lib/db";

export async function listReviewedAppointmentIds(userId: string) {
  const rows = await db.select({ id: reviews.appointmentId }).from(reviews).where(eq(reviews.userId, userId));
  return rows.map((row) => row.id);
}

export async function getMasterRatings() {
  const rows = await db
    .select({ masterId: reviews.masterId, average: avg(reviews.rating), total: count() })
    .from(reviews)
    .groupBy(reviews.masterId);
  return new Map(rows.map((row) => [row.masterId, { average: Number(row.average), total: row.total }]));
}

// Останні відгуки з коментарем — лише від клієнтів із завершеним візитом (відгук прив'язаний до запису).
export async function listLatestReviews(limit = 3) {
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      masterName: masters.name,
    })
    .from(reviews)
    .innerJoin(masters, eq(reviews.masterId, masters.id))
    .where(isNotNull(reviews.comment))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}
