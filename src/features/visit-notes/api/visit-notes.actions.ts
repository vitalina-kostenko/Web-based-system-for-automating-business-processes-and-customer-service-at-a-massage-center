"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notify } from "@/entities/notification";
import { saveNote } from "@/entities/visit-note";
import { NOTE_MAX } from "@/shared/constants/visit-note.constants";
import { appointments, db, masters, user as userTable } from "@/shared/models";
import { requireStaff } from "@/shared/services/auth/session.service";
import { audit } from "@/shared/services/audit/audit.service";
import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

const text = z.string().trim().max(NOTE_MAX);
const schema = z.object({ appointmentId: z.string().min(1).max(100), work: text, attention: text, advice: text });

export async function saveVisitNoteAction(input: z.infer<typeof schema>): Promise<ActionResult> {
  const user = await requireStaff();
  const limited = await actionLimit("saveVisitNoteAction", 30, 60);
  if (limited) return { ok: false, error: limited };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "A note can have up to 1000 characters" };
  const { appointmentId, ...note } = parsed.data;

  const [visit] = await db
    .select({ clientId: appointments.userId, masterId: appointments.masterId, status: appointments.status })
    .from(appointments)
    .innerJoin(masters, and(eq(masters.id, appointments.masterId), eq(masters.userId, user.id)))
    .innerJoin(userTable, eq(userTable.id, appointments.userId))
    .where(eq(appointments.id, appointmentId));

  if (!visit) return { ok: false, error: "Booking not found" };
  if (visit.status !== "completed") return { ok: false, error: "Only for completed visits" };
  const { newAdvice } = await saveNote({ appointmentId, clientId: visit.clientId, masterId: visit.masterId }, note);
  await audit(user, "visit.note", { type: "appointment", id: appointmentId });

  if (newAdvice) {
    await notify(visit.clientId, "Advice from your master", "The master left advice for home after your visit.", { link: "/dashboard/appointments?tab=past", linkLabel: "Read the advice" }).catch(() => undefined);
  }

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
