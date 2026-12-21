"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, masterSchedules, masters } from "@/shared/models";
import { requireAdmin } from "@/shared/services/auth/session.service";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

function toMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

function readDay(formData: FormData, weekday: number) {
  if (!formData.get(`day${weekday}`)) return null;
  const start = timeSchema.safeParse(formData.get(`start${weekday}`));
  const end = timeSchema.safeParse(formData.get(`end${weekday}`));
  if (!start.success || !end.success) return null;
  const startMin = toMinutes(start.data);
  const endMin = toMinutes(end.data);

  return startMin < endMin ? { weekday, startMin, endMin } : null;
}

export async function saveScheduleAction(masterId: string, formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).safeParse(masterId);
  if (!id.success) return;
  const [master] = await db.select({ id: masters.id }).from(masters).where(eq(masters.id, id.data));
  if (!master) return;

  const rows = Array.from({ length: 7 }, (_, weekday) => readDay(formData, weekday))
    .filter((day) => day !== null)
    .map((day) => ({ masterId: master.id, ...day }));

  await db.transaction(async (tx) => {
    await tx.delete(masterSchedules).where(eq(masterSchedules.masterId, master.id));
    if (rows.length) await tx.insert(masterSchedules).values(rows);
  });

  await audit(admin, "schedule.update", { type: "master", id: master.id }, { days: rows.map((r) => r.weekday) });
  revalidatePath("/dashboard", "layout");
}
