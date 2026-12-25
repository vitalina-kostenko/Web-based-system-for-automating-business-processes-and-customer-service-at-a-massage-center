"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMasterById } from "@/entities/master";
import { saveRate } from "@/entities/payroll";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { audit } from "@/shared/services/audit/audit.service";
import type { ActionResult } from "@/shared/interfaces";

const schema = z.object({
  masterId: z.string().min(1).max(100),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  percent: z.number().int().min(0).max(100),
});

export async function saveRateAction(input: z.infer<typeof schema>): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a percentage from 0 to 100" };
  const { masterId, month, percent } = parsed.data;
  if (!(await getMasterById(masterId))) return { ok: false, error: "Master not found" };
  await saveRate({ masterId, fromMonth: month, percent });
  await audit(admin, "payroll.rate", { type: "master", id: masterId }, { month, percent });
  revalidatePath("/dashboard/admin/reports");

  return { ok: true };
}
