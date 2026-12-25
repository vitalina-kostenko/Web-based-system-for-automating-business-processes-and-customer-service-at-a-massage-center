import { desc, eq } from "drizzle-orm";
import { db, visitNotes } from "@/shared/models";
import { decryptField, encryptField } from "@/shared/services/crypto/field-crypto.util";

// interface
export interface IVisitNoteText { work: string; attention: string; advice: string }
export interface IVisitNote extends IVisitNoteText { appointmentId: string; clientId: string; updatedAt: Date }

// utils
function read(value: string | null) {
  try {
    return decryptField(value, "visit.note") ?? "";
  } catch (error) {
    console.error("[visit-note] cannot be read", error instanceof Error ? error.message : error);

    return "";
  }
}

const reveal = (row: typeof visitNotes.$inferSelect): IVisitNote => ({
  appointmentId: row.appointmentId,
  clientId: row.clientId,
  updatedAt: row.updatedAt,
  work: read(row.work),
  attention: read(row.attention),
  advice: read(row.advice),
});

export async function listMasterNotes(masterId: string) {
  return (await db.select().from(visitNotes).where(eq(visitNotes.masterId, masterId)).orderBy(desc(visitNotes.updatedAt))).map(reveal);
}

export async function listAdvice(clientId: string) {
  const rows = await db.select({ appointmentId: visitNotes.appointmentId, advice: visitNotes.advice }).from(visitNotes).where(eq(visitNotes.clientId, clientId));

  return new Map(rows.map((row) => [row.appointmentId, read(row.advice)] as const).filter(([, advice]) => advice));
}

export async function saveNote(ids: { appointmentId: string; clientId: string; masterId: string }, text: IVisitNoteText) {
  const [before] = await db.select({ advice: visitNotes.advice }).from(visitNotes).where(eq(visitNotes.appointmentId, ids.appointmentId));

  if (!text.work && !text.attention && !text.advice) {
    await db.delete(visitNotes).where(eq(visitNotes.appointmentId, ids.appointmentId));

    return { newAdvice: false };
  }

  const sealed = {
    work: encryptField(text.work || null, "visit.note"),
    attention: encryptField(text.attention || null, "visit.note"),
    advice: encryptField(text.advice || null, "visit.note"),
    updatedAt: new Date(),
  };

  await db.insert(visitNotes).values({ ...ids, ...sealed }).onConflictDoUpdate({ target: visitNotes.appointmentId, set: sealed });

  return { newAdvice: Boolean(text.advice) && !before?.advice };
}
