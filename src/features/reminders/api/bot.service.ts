import { eq } from "drizzle-orm";
import { db, services } from "@/shared/lib/db";
import { listAppointments } from "@/entities/appointment";
import {
  describeSchedule,
  getAutoBooking,
  initialNextDate,
  isValidEvery,
  MAX_EVERY_DAYS,
  normalizeTime,
  patchAutoBooking,
} from "@/entities/auto-booking";
import { botTexts, consumeLinkToken, getLinkByChat, parseCommand, unlinkUser } from "@/entities/telegram";
import { audit } from "@/shared/lib/audit/audit.service";
import { limitMessage, rateLimit } from "@/shared/lib/rate-limit/rate-limit.service";
import type { Sender } from "@/shared/lib/telegram/telegram.service";

export type TelegramUpdate = {
  message?: { text?: string; chat?: { id?: number | string; type?: string }; from?: { username?: string } };
};

/** Обробляє одне оновлення від Telegram. Відповідає лише в особистих чатах. */
export async function handleUpdate(update: TelegramUpdate, send: Sender, now = new Date()): Promise<string> {
  const message = update.message;
  if (!message?.text || message.chat?.id === undefined) return "ignored";
  if (message.chat.type && message.chat.type !== "private") return "ignored";
  const chatId = String(message.chat.id);
  const reply = (text: string) => send(chatId, text);

  const limit = await rateLimit(`tg:${chatId}`, 20, 60);
  if (!limit.allowed) {
    await reply(limitMessage(limit));
    return "limited";
  }

  const command = parseCommand(message.text);
  if (command.cmd === "start") {
    if (!command.token) {
      await reply(botTexts.welcome);
      return "welcome";
    }
    const userId = await consumeLinkToken(command.token, { chatId, username: message.from?.username ?? "" }, now);
    if (!userId) {
      await reply(botTexts.badToken);
      return "bad-token";
    }
    await audit({ id: userId }, "telegram.linked", { type: "user", id: userId });
    await reply(botTexts.linked);
    return "linked";
  }
  if (command.cmd === "help" || command.cmd === "unknown") {
    await reply(command.cmd === "help" ? botTexts.help : botTexts.unknown);
    return command.cmd;
  }

  const link = await getLinkByChat(chatId);
  if (!link) {
    await reply(botTexts.notLinked);
    return "not-linked";
  }

  if (command.cmd === "stop") {
    await unlinkUser(link.userId);
    await audit({ id: link.userId }, "telegram.unlinked", { type: "user", id: link.userId });
    await reply(botTexts.stopped);
    return "stopped";
  }

  if (command.cmd === "visits" || command.cmd === "status") {
    const upcoming = (await listAppointments({ userId: link.userId }))
      .filter((a) => a.status !== "cancelled" && a.startsAt > now)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .slice(0, 5);
    await reply(
      upcoming.length
        ? upcoming
            .map((a) => `${a.startsAt.toLocaleString("uk-UA", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · ${a.serviceName} · ${a.masterName}`)
            .join("\n")
        : botTexts.noVisits,
    );
    return "visits";
  }

  // /auto
  if (command.cmd !== "auto") return "ignored";
  const auto = await getAutoBooking(link.userId);
  if (command.action === "show") {
    if (!auto) await reply(botTexts.noAutoSetup);
    else {
      const [service] = await db.select({ name: services.name }).from(services).where(eq(services.id, auto.serviceId));
      await reply(`Автозапис ${auto.enabled ? "увімкнено" : "вимкнено"}: ${service?.name ?? "послуга"}, ${describeSchedule(auto.everyDays, auto.timeOfDay)}.\nНаступний візит планується на ${auto.nextDate}.`);
    }
    return "auto-show";
  }
  if (!auto) {
    await reply(botTexts.noAutoSetup);
    return "auto-missing";
  }
  if (command.action === "off") {
    await patchAutoBooking(link.userId, { enabled: false });
    await audit({ id: link.userId }, "auto_booking.off", { type: "user", id: link.userId }, { via: "telegram" });
    await reply("Автозапис вимкнено.");
    return "auto-off";
  }
  if (command.action === "on") {
    await patchAutoBooking(link.userId, { enabled: true });
    await reply(`Автозапис увімкнено: ${describeSchedule(auto.everyDays, auto.timeOfDay)}.`);
    return "auto-on";
  }
  const time = normalizeTime(command.time ?? "");
  if (!isValidEvery(command.everyDays ?? 0) || !time) {
    await reply(`Формат: /auto 20 18:00 (кількість днів від 1 до ${MAX_EVERY_DAYS} і час ГГ:ХХ).`);
    return "auto-bad";
  }
  const history = await listAppointments({ userId: link.userId });
  const last = history.filter((a) => a.status === "completed").sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];
  await patchAutoBooking(link.userId, {
    enabled: true,
    everyDays: command.everyDays,
    timeOfDay: time,
    nextDate: initialNextDate(last?.startsAt ?? null, command.everyDays as number, now),
  });
  await audit({ id: link.userId }, "auto_booking.set", { type: "user", id: link.userId }, { everyDays: command.everyDays, time, via: "telegram" });
  await reply(`Готово: ${describeSchedule(command.everyDays as number, time)}. Записую автоматично, коли є вільне вікно.`);
  return "auto-set";
}

