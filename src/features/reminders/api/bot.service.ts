import { and, eq } from "drizzle-orm";
import { appointments, db, services } from "@/shared/models";
import {
  getAppointmentView,
  isEditable,
  listAppointments,
  listRescheduleSlots,
  rescheduleAppointment,
  rescheduleNotice,
  toDateKey,
} from "@/entities/appointment";
import { notify } from "@/entities/notification";
import { notifyWaitlist } from "@/entities/waitlist";
import {
  describeSchedule,
  getAutoBooking,
  initialNextDate,
  isValidEvery,
  MAX_EVERY_DAYS,
  normalizeTime,
  patchAutoBooking,
} from "@/entities/auto-booking";
import { botTexts, consumeLinkToken, escapeText, formatWhen, getLinkByChat, googleCalendarUrl, parseCommand, setLinkLocale, unlinkUser } from "@/entities/telegram";
import { defaultLocale, isLocale, localeNames, localeTags, locales, makeT, type Locale } from "@/shared/i18n";
import { audit } from "@/shared/services/audit/audit.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { answerCallback, type Answerer, type Button, type SendOptions, type Sender } from "@/shared/services/telegram/telegram.service";

type Chat = { id?: number | string; type?: string };
export type TelegramUpdate = {
  message?: { text?: string; chat?: Chat; from?: { username?: string } };
  callback_query?: { id?: string; data?: string; message?: { message_id?: number; chat?: Chat } };
};

// constant
const SLOT_DAYS = 14;
const MAX_DAYS = 9;
const MAX_SLOTS = 12;

// utils
const siteUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
/** Telegram rejects buttons with non-https links, so link buttons exist only when the site address is https. */
const linkButton = (text: string, path: string): Button[] => (siteUrl().startsWith("https://") ? [{ text, url: `${siteUrl()}${path}` }] : []);
const rows = (buttons: Button[], perRow: number) => Array.from({ length: Math.ceil(buttons.length / perRow) }, (_, index) => buttons.slice(index * perRow, index * perRow + perRow));
const shortDay = (date: Date, locale: Locale) => date.toLocaleDateString(localeTags[locale], { weekday: "short", day: "numeric", month: "short" });
const hhmm = (date: Date, locale: Locale) => date.toLocaleTimeString(localeTags[locale], { hour: "2-digit", minute: "2-digit" });
const localeOf = (value: string | undefined | null): Locale => (isLocale(value) ? value : defaultLocale);
const languageButtons = (): Button[][] => [locales.map((code) => ({ text: localeNames[code].full, data: `lg:${code}` }))];

/** The client's own appointment that can still be moved (only theirs, only future, only pending or confirmed). */
async function loadMovable(userId: string, id: string, now: Date) {
  const [row] = await db.select().from(appointments).where(and(eq(appointments.id, id), eq(appointments.userId, userId)));
  return row && isEditable(row.status) && row.startsAt > now ? row : null;
}

async function movableVisits(userId: string, now: Date) {
  return (await listAppointments({ userId }))
    .filter((a) => isEditable(a.status) && a.startsAt > now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    .slice(0, 5);
}

export async function handleUpdate(update: TelegramUpdate, send: Sender, now = new Date(), answer: Answerer = answerCallback): Promise<string> {
  if (update.callback_query) return handleCallback(update.callback_query, send, now, answer);
  const message = update.message;
  if (!message?.text || message.chat?.id === undefined) return "ignored";
  if (message.chat.type && message.chat.type !== "private") return "ignored";
  const chatId = String(message.chat.id);
  const reply = (text: string, options: SendOptions = {}) => send(chatId, text, { html: true, ...options });
  const existing = await getLinkByChat(chatId);
  const locale = localeOf(existing?.locale);
  const t = makeT(locale);
  const texts = botTexts(t);

  const limit = await rateLimit(`tg:${chatId}`, 20, 60);
  if (!limit.allowed) {
    await reply(escapeText(limitMessage(limit)));
    return "limited";
  }

  const command = parseCommand(message.text);
  if (command.cmd === "start") {
    if (!command.token) {
      await reply(texts.welcome, { buttons: [linkButton(`🌿 ${t("Відкрити кабінет")}`, "/dashboard/reminders"), ...languageButtons()].filter((row) => row.length) });
      return "welcome";
    }
    const userId = await consumeLinkToken(command.token, { chatId, username: message.from?.username ?? "" }, now);
    if (!userId) {
      await reply(texts.badToken);
      return "bad-token";
    }
    await audit({ id: userId }, "telegram.linked", { type: "user", id: userId });
    await reply(texts.linked, { buttons: [linkButton(`📅 ${t("Мої записи")}`, "/dashboard/appointments"), ...languageButtons()].filter((row) => row.length) });
    return "linked";
  }
  if (command.cmd === "help" || command.cmd === "unknown") {
    await reply(command.cmd === "help" ? texts.help : texts.unknown);
    return command.cmd;
  }
  if (command.cmd === "language") {
    await reply(texts.language, { buttons: languageButtons() });
    return "language";
  }

  const link = existing;
  if (!link) {
    await reply(texts.notLinked);
    return "not-linked";
  }

  if (command.cmd === "stop") {
    await unlinkUser(link.userId);
    await audit({ id: link.userId }, "telegram.unlinked", { type: "user", id: link.userId });
    await reply(texts.stopped);
    return "stopped";
  }

  if (command.cmd === "visits" || command.cmd === "status") {
    const upcoming = (await listAppointments({ userId: link.userId }))
      .filter((a) => a.status !== "cancelled" && a.startsAt > now)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .slice(0, 5);
    if (!upcoming.length) {
      await reply(texts.noVisits, { buttons: [linkButton(`🌿 ${t("Записатись")}`, "/dashboard/book")].filter((row) => row.length) });
      return "visits";
    }
    const lines = upcoming.map((a) => `🗓 <b>${escapeText(formatWhen(a.startsAt, false, locale))}</b>\n🌿 ${escapeText(t(a.serviceName))} · ${escapeText(t(a.masterName))}`);
    const moveButtons = upcoming.filter((a) => isEditable(a.status)).map((a) => ({ text: `🔁 ${shortDay(a.startsAt, locale)}, ${hhmm(a.startsAt, locale)}`, data: `mv:${a.id}` }));
    await reply(`📅 <b>${t("Найближчі візити")}</b>\n\n${lines.join("\n\n")}${moveButtons.length ? `\n\n${t("Щоб перенести запис, оберіть його нижче.")}` : ""}`, {
      buttons: [...rows(moveButtons, 2), linkButton(`📋 ${t("Усі записи")}`, "/dashboard/appointments")].filter((row) => row.length),
    });
    return "visits";
  }

  if (command.cmd === "move") {
    await showMoveMenu(chatId, link.userId, send, now, locale);
    return "move";
  }

  if (command.cmd !== "auto") return "ignored";
  const auto = await getAutoBooking(link.userId);
  if (command.action === "show") {
    if (!auto) await reply(texts.noAutoSetup);
    else {
      const [service] = await db.select({ name: services.name }).from(services).where(eq(services.id, auto.serviceId));
      await reply(
        `🤖 <b>${auto.enabled ? t("Автозапис увімкнено") : t("Автозапис вимкнено")}</b>\n\n🌿 ${escapeText(t(service?.name ?? "послуга"))}\n🔁 ${escapeText(t(describeSchedule(auto.everyDays, auto.timeOfDay)))}\n🗓 ${t("Наступний візит")}: ${escapeText(auto.nextDate)}`,
      );
    }
    return "auto-show";
  }
  if (!auto) {
    await reply(texts.noAutoSetup);
    return "auto-missing";
  }
  if (command.action === "off") {
    await patchAutoBooking(link.userId, { enabled: false });
    await audit({ id: link.userId }, "auto_booking.off", { type: "user", id: link.userId }, { via: "telegram" });
    await reply(`⏸ ${t("Автозапис вимкнено. Увімкнути знову:")} <code>/auto on</code>`);
    return "auto-off";
  }
  if (command.action === "on") {
    await patchAutoBooking(link.userId, { enabled: true });
    await reply(`▶️ <b>${t("Автозапис увімкнено")}</b>\n🔁 ${escapeText(t(describeSchedule(auto.everyDays, auto.timeOfDay)))}`);
    return "auto-on";
  }
  const time = normalizeTime(command.time ?? "");
  if (!isValidEvery(command.everyDays ?? 0) || !time) {
    await reply(`⚠️ ${t("Формат:")} <code>/auto 20 18:00</code> (${t("кількість днів від 1 до {max} і час ГГ:ХХ", { max: MAX_EVERY_DAYS })}).`);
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
  await reply(`✅ <b>${t("Готово:")}</b> ${escapeText(t(describeSchedule(command.everyDays as number, time)))}.\n${t("Записую автоматично, коли є вільне вікно.")}`);
  return "auto-set";
}



// The list of visits the client can move; the first step of the /move flow.
async function showMoveMenu(chatId: string, userId: string, send: Sender, now: Date, locale: Locale, edit?: number) {
  const t = makeT(locale);
  const visits = await movableVisits(userId, now);
  if (!visits.length) {
    await sendOrEdit(send, chatId, botTexts(t).nothingToMove, { buttons: [linkButton(`🌿 ${t("Записатись")}`, "/dashboard/book")].filter((row) => row.length) }, edit);
    return;
  }
  const buttons = visits.map((a) => [{ text: `${shortDay(a.startsAt, locale)}, ${hhmm(a.startsAt, locale)} · ${t(a.serviceName)}`, data: `mv:${a.id}` }]);
  await sendOrEdit(send, chatId, `🔁 <b>${t("Який запис перенести?")}</b>`, { buttons }, edit);
}

// Editing a message can fail (too old, unchanged), then the answer goes out as a new message.
async function sendOrEdit(send: Sender, chatId: string, text: string, options: SendOptions, edit?: number) {
  const result = await send(chatId, text, { html: true, ...options, ...(edit ? { edit } : {}) });
  if (!result.ok && edit) await send(chatId, text, { html: true, ...options });
}

async function handleCallback(query: NonNullable<TelegramUpdate["callback_query"]>, send: Sender, now: Date, answer: Answerer): Promise<string> {
  const chat = query.message?.chat;
  if (!query.id || chat?.id === undefined || (chat.type && chat.type !== "private")) return "ignored";
  const chatId = String(chat.id);
  const edit = query.message?.message_id;
  await answer(query.id);

  const limit = await rateLimit(`tg:${chatId}`, 40, 60);
  if (!limit.allowed) return "limited";
  const link = await getLinkByChat(chatId);
  const locale = localeOf(link?.locale);
  const t = makeT(locale);
  if (!link) {
    await send(chatId, botTexts(t).notLinked, { html: true });
    return "not-linked";
  }
  const [action = "", id = "", value = ""] = (query.data ?? "").split(":");
  const back = (id: string): Button[] => [{ text: `↩️ ${t("Назад")}`, data: id ? `mv:${id}` : "mm" }];

  if (action === "lg") {
    if (!isLocale(id)) return "ignored";
    await setLinkLocale(link.userId, id);
    const next = botTexts(makeT(id));
    await sendOrEdit(send, chatId, `${next.languageSet}\n\n${next.help}`, {}, edit);
    return "language-set";
  }

  if (action === "mm") {
    await showMoveMenu(chatId, link.userId, send, now, locale, edit);
    return "move";
  }
  const visit = id ? await loadMovable(link.userId, id, now) : null;
  if (!visit) {
    await sendOrEdit(send, chatId, `⚠️ ${t("Цей запис уже не можна перенести.")}`, { buttons: [back("")] }, edit);
    return "move-unavailable";
  }
  const view = await getAppointmentView(visit.id);
  const title = `🔁 <b>${escapeText(t(view?.serviceName ?? "Запис"))}</b>\n🗓 ${t("Зараз")}: ${escapeText(formatWhen(visit.startsAt, false, locale))}`;

  if (action === "mv") {
    const days: Button[] = [];
    for (let offset = 0; offset < SLOT_DAYS && days.length < MAX_DAYS; offset += 1) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const slots = (await listRescheduleSlots(visit, toDateKey(day))).filter((slot) => slot > now);
      if (slots.length) days.push({ text: shortDay(day, locale), data: `md:${visit.id}:${toDateKey(day)}` });
    }
    if (!days.length) {
      await sendOrEdit(send, chatId, `${title}\n\n😔 ${t("Найближчими днями вільних вікон немає.")}`, { buttons: [back("")] }, edit);
      return "move-no-slots";
    }
    await sendOrEdit(send, chatId, `${title}\n\n${t("Оберіть новий день:")}`, { buttons: [...rows(days, 3), back("")] }, edit);
    return "move-days";
  }

  if (action === "md" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const slots = (await listRescheduleSlots(visit, value)).filter((slot) => slot > now).slice(0, MAX_SLOTS);
    const day = new Date(`${value}T00:00:00`);
    const buttons = slots.map((slot) => ({ text: hhmm(slot, locale), data: `ms:${visit.id}:${Math.floor(slot.getTime() / 1000)}` }));
    await sendOrEdit(
      send,
      chatId,
      `${title}\n\n📆 ${escapeText(shortDay(day, locale))}\n${t("Оберіть час:")}`,
      { buttons: [...rows(buttons, 4), [{ text: `↩️ ${t("Інші дні")}`, data: `mv:${visit.id}` }]] },
      edit,
    );
    return "move-slots";
  }

  if (action === "ms" && /^\d{9,11}$/.test(value)) {
    const start = new Date(Number(value) * 1000);
    if (start <= now) return "ignored";
    const result = await rescheduleAppointment(visit, toDateKey(start), start.toISOString());
    if (!result.ok) {
      await sendOrEdit(send, chatId, `${title}\n\n⚠️ ${escapeText(t(result.error ?? "Не вдалося перенести"))}. ${t("Оберіть інший час.")}`, { buttons: [[{ text: `↩️ ${t("Інші дні")}`, data: `mv:${visit.id}` }]] }, edit);
      return "move-failed";
    }
    await audit({ id: link.userId }, "appointment.rescheduled", { type: "appointment", id: visit.id }, { via: "telegram" });
    await notifyWaitlist(visit.masterId, visit.startsAt).catch(() => undefined);
    const notice = rescheduleNotice({ serviceName: view?.serviceName ?? "Візит", masterName: view?.masterName ?? "", startsAt: visit.startsAt }, start);
    await notify(link.userId, notice.title, notice.body, {
      link: "/dashboard/appointments",
      linkLabel: "Мої записи",
      rows: notice.rows,
      channels: { telegram: async () => ({ ok: true }) },
    }).catch(() => undefined);
    const calendar = googleCalendarUrl({
      title: `${view?.serviceName ?? "Візит"} · Calma`,
      startsAt: start,
      endsAt: new Date(start.getTime() + (visit.endsAt.getTime() - visit.startsAt.getTime())),
      details: `Майстер: ${view?.masterName ?? ""}`,
    });
    await sendOrEdit(
      send,
      chatId,
      [
        `✅ <b>${t("Запис перенесено")}</b>`,
        "",
        `🌿 <b>${escapeText(t(view?.serviceName ?? "Візит"))}</b>${view?.masterName ? `, ${escapeText(t(view.masterName))}` : ""}`,
        `❌ ${t("Було")}: ${escapeText(formatWhen(visit.startsAt, false, locale))}`,
        `✅ ${t("Стало")}: ${escapeText(formatWhen(start, false, locale))}`,
        "",
        t("Новий час очікує підтвердження."),
      ].join("\n"),
      { buttons: [[{ text: `📅 ${t("Додати в Google Календар")}`, url: calendar }], linkButton(`📋 ${t("Мої записи")}`, "/dashboard/appointments")].filter((row) => row.length) },
      edit,
    );
    return "moved";
  }
  return "ignored";
}
