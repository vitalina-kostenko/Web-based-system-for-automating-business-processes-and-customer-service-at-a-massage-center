"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/shared/services/auth/session.service";
import { resetLayout, sanitizeLayout, saveLayout } from "@/entities/dashboard-layout";
import { clientWidgetIds } from "@/features/customize-dashboard/model/widgets.config";
import type { ActionResult } from "@/shared/interfaces";

export async function saveLayoutAction(input: unknown): Promise<ActionResult> {
  const limited = await actionLimit("saveLayoutAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  if (user.role !== "client") return { ok: false, error: "Налаштування огляду доступне клієнтам" };
  const layout = sanitizeLayout(input, clientWidgetIds);
  if (!layout) return { ok: false, error: "Некоректне розташування" };
  await saveLayout(user.id, layout);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function resetLayoutAction(): Promise<ActionResult> {
  const limited = await actionLimit("resetLayoutAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const user = await requireUser();
  await resetLayout(user.id);
  revalidatePath("/dashboard");
  return { ok: true };
}
