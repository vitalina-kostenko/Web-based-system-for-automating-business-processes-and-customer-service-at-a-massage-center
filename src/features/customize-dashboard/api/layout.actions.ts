"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/shared/services/auth/session.service";
import { resetLayout, sanitizeLayout, saveLayout } from "@/entities/dashboard-layout";
import { clientWidgetIds } from "../model/widgets.config";

type Result = { ok: true } | { ok: false; error: string };

export async function saveLayoutAction(input: unknown): Promise<Result> {
  const user = await requireUser();
  if (user.role !== "client") return { ok: false, error: "Налаштування огляду доступне клієнтам" };
  const layout = sanitizeLayout(input, clientWidgetIds);
  if (!layout) return { ok: false, error: "Некоректне розташування" };
  await saveLayout(user.id, layout);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function resetLayoutAction(): Promise<Result> {
  const user = await requireUser();
  await resetLayout(user.id);
  revalidatePath("/dashboard");
  return { ok: true };
}
