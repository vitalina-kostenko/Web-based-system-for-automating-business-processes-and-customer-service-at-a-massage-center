import { avg, count, desc, eq, isNotNull } from "drizzle-orm";
import { appointments, db, masters, reviews, services } from "@/shared/models";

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

export async function getServiceRatings() {
  const rows = await db
    .select({ serviceId: appointments.serviceId, average: avg(reviews.rating), total: count() })
    .from(reviews)
    .innerJoin(appointments, eq(reviews.appointmentId, appointments.id))
    .groupBy(appointments.serviceId);

  return new Map(rows.map((row) => [row.serviceId, { average: Number(row.average), total: row.total }]));
}

export async function listLatestReviews(limit = 3) {
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      masterName: masters.name,
      serviceName: services.name,
      serviceDescription: services.description,
      durationMin: services.durationMin,
    })
    .from(reviews)
    .innerJoin(masters, eq(reviews.masterId, masters.id))
    .innerJoin(appointments, eq(reviews.appointmentId, appointments.id))
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(isNotNull(reviews.comment))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

export async function listMasterReviews(masterId: string, limit = 6) {
  return db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt })
    .from(reviews)
    .where(eq(reviews.masterId, masterId))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}
