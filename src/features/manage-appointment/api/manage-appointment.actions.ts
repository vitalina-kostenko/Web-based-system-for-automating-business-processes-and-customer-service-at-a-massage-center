"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appointments, db, masters } from "@/shared/lib/db";
import { requireUser } from "@/shared/lib/auth/session.service";
import { canChangeStatus } from "@/entities/appointment";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
});

const messages = {
  confirmed: ["Запис підтверджено", "Чекаємо на вас у призначений час."],
  completed: ["Візит завершено", "Дякуємо! Залиште відгук у розділі «Мої записи»."],
  cancelled: ["Запис скасовано", "Ви можете обрати інший час."],
  pending: ["Запис оновлено", ""],
} as const;

export async function updateStatusAction(input: z.infer<typeof schema>) {
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return;
  const { id, status } = parsed.data;

  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
  if (!appointment) return;
  const isOwner = appointment.userId === user.id;
  const isMaster =
    user.role === "staff" &&
    (await db.select({ id: masters.id }).from(masters).where(and(eq(masters.id, appointment.masterId), eq(masters.userId, user.id))))
      .length > 0;
  if (!canChangeStatus(appointment.status, status, { role: user.role, isOwner, isMaster })) return;

  const [updated] = await db
    .update(appointments)
    .set({ status })
    .where(and(eq(appointments.id, id), eq(appointments.status, appointment.status)))
    .returning({ id: appointments.id });
  if (!updated) return;

  if ((user.role === "admin" || isMaster) && !isOwner) {
    const [title, body] = messages[status];
    await notify(appointment.userId, title, body);
  }
  if (status === "cancelled") await notifyWaitlist(appointment.masterId, appointment.startsAt);
  revalidatePath("/dashboard", "layout");
}
