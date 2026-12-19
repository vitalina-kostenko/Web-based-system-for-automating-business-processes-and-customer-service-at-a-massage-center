import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { clientRatings, db } from "@/shared/lib/db";
import { summarizeClientRatings, type ClientRatingSummary } from "../lib/client-rating.util";

export async function saveClientRating(input: {
  appointmentId: string;
  clientId: string;
  masterId: string;
  raterId: string;
  punctuality: number;
  politeness: number;
  followsAdvice: number;
  tags: string[];
}) {
  const values = { id: randomUUID(), ...input };
  await db
    .insert(clientRatings)
    .values(values)
    .onConflictDoUpdate({
      target: clientRatings.appointmentId,
      set: { punctuality: input.punctuality, politeness: input.politeness, followsAdvice: input.followsAdvice, tags: input.tags, raterId: input.raterId },
    });
}

/** Підсумки оцінок для набору клієнтів: бачать усі майстри й адміністратор. */
export async function getClientRatingSummaries(clientIds: string[]): Promise<Map<string, ClientRatingSummary>> {
  const ids = [...new Set(clientIds)].filter(Boolean);
  if (!ids.length) return new Map();
  const rows = await db.select().from(clientRatings).where(inArray(clientRatings.clientId, ids));
  const map = new Map<string, ClientRatingSummary>();
  for (const id of ids) {
    const summary = summarizeClientRatings(rows.filter((r) => r.clientId === id));
    if (summary) map.set(id, summary);
  }
  return map;
}

export async function listRatedAppointmentIds(masterId: string) {
  const rows = await db.select({ id: clientRatings.appointmentId }).from(clientRatings).where(eq(clientRatings.masterId, masterId));
  return rows.map((r) => r.id);
}

export async function listAllRatedAppointmentIds(appointmentIds: string[]) {
  if (!appointmentIds.length) return [];
  const rows = await db.select({ id: clientRatings.appointmentId }).from(clientRatings).where(inArray(clientRatings.appointmentId, appointmentIds));
  return rows.map((r) => r.id);
}
