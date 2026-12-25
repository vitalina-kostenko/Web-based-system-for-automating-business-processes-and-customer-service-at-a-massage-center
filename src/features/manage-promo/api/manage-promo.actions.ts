"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, promoCodes } from "@/shared/models";
import type { ActionResult } from "@/shared/interfaces";
import { requireAdmin } from "@/shared/services/auth/session.service";

const schema = z.object({
  code: z.string().min(3).max(20).regex(/^[A-Za-z0-9_-]+$/),
  kind: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int().min(1).max(100000),
  maxUses: z.coerce.number().int().min(1).optional(),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).refine((promo) => promo.kind !== "percent" || promo.value <= 100, { path: ["value"] });

const toggleSchema = z.object({ id: z.string().min(1), active: z.boolean() });

export async function createPromoAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const raw = Object.fromEntries([...formData].filter(([, value]) => value !== ""));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check the promo code: 3-20 Latin letters or digits, a percentage up to 100" };
  const { code, kind, value, maxUses, expiresAt } = parsed.data;

  const [created] = await db
    .insert(promoCodes)
    .values({
      id: randomUUID(),
      code: code.toUpperCase(),
      kind,
      value,
      maxUses,
      expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`) : null,
    })
    .onConflictDoNothing()
    .returning({ id: promoCodes.id });

  if (!created) return { ok: false, error: "This promo code already exists" };

  await audit(admin, "promo.create", { type: "promo" }, { code: code.toUpperCase(), kind, value });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}

export async function togglePromoAction(id: string, active: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = toggleSchema.safeParse({ id, active });
  if (!parsed.success) return { ok: false, error: "Invalid data" };
  await db.update(promoCodes).set({ active: parsed.data.active }).where(eq(promoCodes.id, parsed.data.id));
  await audit(admin, "promo.toggle", { type: "promo", id: parsed.data.id }, { active: parsed.data.active });
  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
