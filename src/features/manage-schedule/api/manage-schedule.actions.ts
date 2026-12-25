"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, masterSchedules, masters } from "@/shared/models";
import type { ActionResult } from "@/shared/interfaces";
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
  if (!start.success || !end.success) return "wrong" as const;
  const startMin = toMinutes(start.data);
  const endMin = toMinutes(end.data);

  return startMin < endMin ? { weekday, startMin, endMin } : ("wrong" as const);
}

export async function saveScheduleAction(masterId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = z.string().min(1).safeParse(masterId);
  if (!id.success) return { ok: false, error: "Master not found" };
  const [master] = await db.select({ id: masters.id }).from(masters).where(eq(masters.id, id.data));
  if (!master) return { ok: false, error: "Master not found" };
  const days = Array.from({ length: 7 }, (_, weekday) => readDay(formData, weekday));
  if (days.includes("wrong")) return { ok: false, error: "The end of a working day must be later than its start" };
  const rows = days.filter((day) => day !== null && day !== "wrong").map((day) => ({ masterId: master.id, ...day }));

  await db.transaction(async (tx) => {
    await tx.delete(masterSchedules).where(eq(masterSchedules.masterId, master.id));
    if (rows.length) await tx.insert(masterSchedules).values(rows);
  });

  await audit(admin, "schedule.update", { type: "master", id: master.id }, { days: rows.map((r) => r.weekday) });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
