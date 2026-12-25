"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, masterServices, masters, services } from "@/shared/models";
import type { ActionResult } from "@/shared/interfaces";
import { requireAdmin } from "@/shared/services/auth/session.service";

const schema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300),
  category: z.string().min(2).max(40),
  durationMin: z.coerce.number().int().min(15).max(240),
  price: z.coerce.number().int().min(1).max(100000),
});

export async function createServiceAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Check the service: title from 2 characters, duration 15-240 min, price from 1 ₴" };
  const id = randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(services).values({ id, ...parsed.data });
    const activeMasters = await tx.select({ id: masters.id }).from(masters).where(eq(masters.active, true));

    if (activeMasters.length) {
      await tx.insert(masterServices).values(activeMasters.map((m) => ({ masterId: m.id, serviceId: id })));
    }
  });

  await audit(admin, "service.create", { type: "service", id }, { name: parsed.data.name, price: parsed.data.price });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}

const toggleSchema = z.object({ id: z.string().min(1), active: z.boolean() });

export async function toggleServiceAction(id: string, active: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = toggleSchema.safeParse({ id, active });
  if (!parsed.success) return { ok: false, error: "Invalid data" };
  await db.update(services).set({ active: parsed.data.active }).where(eq(services.id, parsed.data.id));
  await audit(admin, "service.toggle", { type: "service", id: parsed.data.id }, { active: parsed.data.active });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
