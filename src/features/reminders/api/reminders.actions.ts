"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, masterServices, services } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import { listAppointments } from "@/entities/appointment";
import {
  deleteAutoBooking,
  getAutoBooking,
  initialNextDate,
  isValidEvery,
  MAX_EVERY_DAYS,
  normalizeTime,
  patchAutoBooking,
  saveAutoBooking,
} from "@/entities/auto-booking";
import { createLinkToken, setLinkOptions, unlinkUser } from "@/entities/telegram";
import { audit } from "@/shared/services/audit/audit.service";
import { botUsername, isTelegramConfigured } from "@/shared/services/telegram/telegram.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

// interface
type RemindersResult = ActionResult<{ message?: string; url?: string }>;


export async function createTelegramLinkAction(): Promise<RemindersResult> {
  const user = await requireUser();
  const limit = await rateLimit(`tg-link:${user.id}`, 5, 300);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  if (!isTelegramConfigured() || !botUsername()) return { ok: false, error: "Telegram-бот ще не підключено адміністратором" };
  const token = await createLinkToken(user.id);
  return { ok: true, url: `https://t.me/${botUsername()}?start=${token}`, message: "Посилання діє 15 хвилин" };
}

export async function unlinkTelegramAction(): Promise<RemindersResult> {
  const user = await requireUser();
  await unlinkUser(user.id);
  await audit({ id: user.id }, "telegram.unlinked", { type: "user", id: user.id });
  revalidatePath("/dashboard/reminders");
  return { ok: true };
}

const optionsSchema = z.object({ remindVisits: z.boolean(), remindToBook: z.boolean() });

export async function saveTelegramOptionsAction(input: z.infer<typeof optionsSchema>): Promise<RemindersResult> {
  const user = await requireUser();
  const parsed = optionsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Некоректні налаштування" };
  await setLinkOptions(user.id, parsed.data);
  revalidatePath("/dashboard/reminders");
  return { ok: true, message: "Збережено" };
}

const autoSchema = z.object({
  enabled: z.boolean(),
  everyDays: z.number().int(),
  time: z.string(),
  serviceId: z.string().min(1),
  masterId: z.string().nullable(),
});

export async function saveAutoBookingAction(input: z.infer<typeof autoSchema>): Promise<RemindersResult> {
  const user = await requireUser();
  const limit = await rateLimit(`auto:${user.id}`, 10, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = autoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Перевірте налаштування" };
  const time = normalizeTime(parsed.data.time);
  if (!time) return { ok: false, error: "Час у форматі ГГ:ХХ" };
  if (!isValidEvery(parsed.data.everyDays)) return { ok: false, error: `Періодичність від 1 до ${MAX_EVERY_DAYS} днів` };
  const [service] = await db.select().from(services).where(and(eq(services.id, parsed.data.serviceId), eq(services.active, true)));
  if (!service) return { ok: false, error: "Послугу не знайдено" };
  if (parsed.data.masterId) {
    const [link] = await db
      .select()
      .from(masterServices)
      .where(and(eq(masterServices.masterId, parsed.data.masterId), eq(masterServices.serviceId, service.id)));
    if (!link) return { ok: false, error: "Цей майстер не надає обрану послугу" };
  }
  const existing = await getAutoBooking(user.id);
  const history = await listAppointments({ userId: user.id });
  const last = history.filter((a) => a.status === "completed").sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];
  await saveAutoBooking({
    userId: user.id,
    enabled: parsed.data.enabled,
    everyDays: parsed.data.everyDays,
    timeOfDay: time,
    serviceId: service.id,
    masterId: parsed.data.masterId,
    nextDate: existing && existing.everyDays === parsed.data.everyDays ? existing.nextDate : initialNextDate(last?.startsAt ?? null, parsed.data.everyDays),
  });
  await audit({ id: user.id }, "auto_booking.set", { type: "user", id: user.id }, { everyDays: parsed.data.everyDays, time, enabled: parsed.data.enabled });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: parsed.data.enabled ? "Автозапис увімкнено" : "Збережено, автозапис вимкнено" };
}

export async function toggleAutoBookingAction(input: { enabled: boolean }): Promise<RemindersResult> {
  const user = await requireUser();
  if (!(await getAutoBooking(user.id))) return { ok: false, error: "Спершу налаштуйте автозапис" };
  await patchAutoBooking(user.id, { enabled: input.enabled });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function removeAutoBookingAction(): Promise<RemindersResult> {
  const user = await requireUser();
  await deleteAutoBooking(user.id);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
