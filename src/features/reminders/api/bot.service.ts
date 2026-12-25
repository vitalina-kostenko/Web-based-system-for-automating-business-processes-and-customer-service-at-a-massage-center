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
import { DEFAULT_LOCALE, isLocale, LOCALE_NAMES, LOCALE_TAGS, LOCALES, type Locale } from "@/shared/i18n";
import { makeT } from "@/shared/i18n/translate.util";
import { audit } from "@/shared/services/audit/audit.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { answerCallback, type Answerer, type IButton, type ISendOptions, type Sender } from "@/shared/services/telegram/telegram.service";

interface IChat { id?: number | string; type?: string }

export interface ITelegramUpdate {
  message?: { text?: string; chat?: IChat; from?: { username?: string } };
  callback_query?: { id?: string; data?: string; message?: { message_id?: number; chat?: IChat } };
}

// constant
const SLOT_DAYS = 14;
const MAX_DAYS = 9;
const MAX_SLOTS = 12;

// utils
const siteUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
const linkButton = (text: string, path: string): IButton[] => (siteUrl().startsWith("https://") ? [{ text, url: `${siteUrl()}${path}` }] : []);
const rows = (buttons: IButton[], perRow: number) => Array.from({ length: Math.ceil(buttons.length / perRow) }, (_, index) => buttons.slice(index * perRow, index * perRow + perRow));
const shortDay = (date: Date, locale: Locale) => date.toLocaleDateString(LOCALE_TAGS[locale], { weekday: "short", day: "numeric", month: "short" });
const hhmm = (date: Date, locale: Locale) => date.toLocaleTimeString(LOCALE_TAGS[locale], { hour: "2-digit", minute: "2-digit" });
const localeOf = (value: string | undefined | null): Locale => (isLocale(value) ? value : DEFAULT_LOCALE);
const languageButtons = (): IButton[][] => [LOCALES.map((code) => ({ text: LOCALE_NAMES[code].full, data: `lg:${code}` }))];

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

export async function handleUpdate(update: ITelegramUpdate, send: Sender, now = new Date(), answer: Answerer = answerCallback): Promise<string> {
  if (update.callback_query) return handleCallback(update.callback_query, send, now, answer);
  const message = update.message;
  if (!message?.text || message.chat?.id === undefined) return "ignored";
  if (message.chat.type && message.chat.type !== "private") return "ignored";
  const chatId = String(message.chat.id);
  const reply = (text: string, options: ISendOptions = {}) => send(chatId, text, { html: true, ...options });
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
      await reply(texts.welcome, { buttons: [linkButton(`🌿 ${t("Open my account")}`, "/dashboard/reminders"), ...languageButtons()].filter((row) => row.length) });

      return "welcome";
    }

    const userId = await consumeLinkToken(command.token, { chatId, username: message.from?.username ?? "" }, now);

    if (!userId) {
      await reply(texts.badToken);

      return "bad-token";
    }

    await audit({ id: userId }, "telegram.linked", { type: "user", id: userId });
    await reply(texts.linked, { buttons: [linkButton(`📅 ${t("My bookings")}`, "/dashboard/appointments"), ...languageButtons()].filter((row) => row.length) });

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
      await reply(texts.noVisits, { buttons: [linkButton(`🌿 ${t("Book now")}`, "/dashboard/book")].filter((row) => row.length) });

      return "visits";
    }

    const lines = upcoming.map((a) => `🗓 <b>${escapeText(formatWhen(a.startsAt, false, locale))}</b>\n🌿 ${escapeText(t(a.serviceName))} · ${escapeText(t(a.masterName))}`);
    const moveButtons = upcoming.filter((a) => isEditable(a.status)).map((a) => ({ text: `🔁 ${shortDay(a.startsAt, locale)}, ${hhmm(a.startsAt, locale)}`, data: `mv:${a.id}` }));

    await reply(`📅 <b>${t("Upcoming visits")}</b>\n\n${lines.join("\n\n")}${moveButtons.length ? `\n\n${t("To move a booking, choose it below.")}` : ""}`, {
      buttons: [...rows(moveButtons, 2), linkButton(`📋 ${t("All bookings")}`, "/dashboard/appointments")].filter((row) => row.length),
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
        `🤖 <b>${auto.enabled ? t("Auto-booking enabled") : t("Auto-booking is off")}</b>\n\n🌿 ${escapeText(t(service?.name ?? "treatment"))}\n🔁 ${escapeText(t(describeSchedule(auto.everyDays, auto.timeOfDay)))}\n🗓 ${t("Next visit")}: ${escapeText(auto.nextDate)}`,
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
    await reply(`⏸ ${t("Auto-booking is off. Turn it on again:")} <code>/auto on</code>`);

    return "auto-off";
  }

  if (command.action === "on") {
    await patchAutoBooking(link.userId, { enabled: true });
    await reply(`▶️ <b>${t("Auto-booking enabled")}</b>\n🔁 ${escapeText(t(describeSchedule(auto.everyDays, auto.timeOfDay)))}`);

    return "auto-on";
  }

  const time = normalizeTime(command.time ?? "");

  if (!isValidEvery(command.everyDays ?? 0) || !time) {
    await reply(`⚠️ ${t("Format:")} <code>/auto 20 18:00</code> (${t("number of days from 1 to {max} and time HH:MM", { max: MAX_EVERY_DAYS })}).`);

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
  await reply(`✅ <b>${t("Done:")}</b> ${escapeText(t(describeSchedule(command.everyDays as number, time)))}.\n${t("I book automatically when a slot is free.")}`);

  return "auto-set";
}

async function showMoveMenu(chatId: string, userId: string, send: Sender, now: Date, locale: Locale, edit?: number) {
  const t = makeT(locale);
  const visits = await movableVisits(userId, now);

  if (!visits.length) {
    await sendOrEdit(send, chatId, botTexts(t).nothingToMove, { buttons: [linkButton(`🌿 ${t("Book now")}`, "/dashboard/book")].filter((row) => row.length) }, edit);

    return;
  }

  const buttons = visits.map((a) => [{ text: `${shortDay(a.startsAt, locale)}, ${hhmm(a.startsAt, locale)} · ${t(a.serviceName)}`, data: `mv:${a.id}` }]);
  await sendOrEdit(send, chatId, `🔁 <b>${t("Which booking do you want to move?")}</b>`, { buttons }, edit);
}

async function sendOrEdit(send: Sender, chatId: string, text: string, options: ISendOptions, edit?: number) {
  const result = await send(chatId, text, { html: true, ...options, ...(edit ? { edit } : {}) });
  if (!result.ok && edit) await send(chatId, text, { html: true, ...options });
}

async function handleCallback(query: NonNullable<ITelegramUpdate["callback_query"]>, send: Sender, now: Date, answer: Answerer): Promise<string> {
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
  const back = (id: string): IButton[] => [{ text: `↩️ ${t("Back")}`, data: id ? `mv:${id}` : "mm" }];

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
    await sendOrEdit(send, chatId, `⚠️ ${t("This booking can no longer be moved.")}`, { buttons: [back("")] }, edit);

    return "move-unavailable";
  }

  const view = await getAppointmentView(visit.id);
  const title = `🔁 <b>${escapeText(t(view?.serviceName ?? "Book"))}</b>\n🗓 ${t("Now")}: ${escapeText(formatWhen(visit.startsAt, false, locale))}`;

  if (action === "mv") {
    const days: IButton[] = [];

    for (let offset = 0; offset < SLOT_DAYS && days.length < MAX_DAYS; offset += 1) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const slots = (await listRescheduleSlots(visit, toDateKey(day))).filter((slot) => slot > now);
      if (slots.length) days.push({ text: shortDay(day, locale), data: `md:${visit.id}:${toDateKey(day)}` });
    }

    if (!days.length) {
      await sendOrEdit(send, chatId, `${title}\n\n😔 ${t("There are no free slots in the coming days.")}`, { buttons: [back("")] }, edit);

      return "move-no-slots";
    }

    await sendOrEdit(send, chatId, `${title}\n\n${t("Choose a new day:")}`, { buttons: [...rows(days, 3), back("")] }, edit);

    return "move-days";
  }

  if (action === "md" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const slots = (await listRescheduleSlots(visit, value)).filter((slot) => slot > now).slice(0, MAX_SLOTS);
    const day = new Date(`${value}T00:00:00`);
    const buttons = slots.map((slot) => ({ text: hhmm(slot, locale), data: `ms:${visit.id}:${Math.floor(slot.getTime() / 1000)}` }));

    await sendOrEdit(
      send,
      chatId,
      `${title}\n\n📆 ${escapeText(shortDay(day, locale))}\n${t("Choose a time:")}`,
      { buttons: [...rows(buttons, 4), [{ text: `↩️ ${t("Other days")}`, data: `mv:${visit.id}` }]] },
      edit,
    );

    return "move-slots";
  }

  if (action === "ms" && /^\d{9,11}$/.test(value)) {
    const start = new Date(Number(value) * 1000);
    if (start <= now) return "ignored";
    const result = await rescheduleAppointment(visit, toDateKey(start), start.toISOString());

    if (!result.ok) {
      await sendOrEdit(send, chatId, `${title}\n\n⚠️ ${escapeText(t(result.error ?? "Could not reschedule"))}. ${t("Please choose another time.")}`, { buttons: [[{ text: `↩️ ${t("Other days")}`, data: `mv:${visit.id}` }]] }, edit);

      return "move-failed";
    }

    await audit({ id: link.userId }, "appointment.rescheduled", { type: "appointment", id: visit.id }, { via: "telegram" });
    await notifyWaitlist(visit.masterId, visit.startsAt).catch(() => undefined);
    const notice = rescheduleNotice({ serviceName: view?.serviceName ?? "Visit", masterName: view?.masterName ?? "", startsAt: visit.startsAt }, start);

    await notify(link.userId, notice.title, notice.body, {
      link: "/dashboard/appointments",
      linkLabel: "My bookings",
      rows: notice.rows,
      channels: { telegram: async () => ({ ok: true }) },
    }).catch(() => undefined);

    const calendar = googleCalendarUrl({
      title: `${view?.serviceName ?? "Visit"} · Calma`,
      startsAt: start,
      endsAt: new Date(start.getTime() + (visit.endsAt.getTime() - visit.startsAt.getTime())),
      details: `Master: ${view?.masterName ?? ""}`,
    });

    await sendOrEdit(
      send,
      chatId,
      [
        `✅ <b>${t("Booking rescheduled")}</b>`,
        "",
        `🌿 <b>${escapeText(t(view?.serviceName ?? "Visit"))}</b>${view?.masterName ? `, ${escapeText(t(view.masterName))}` : ""}`,
        `❌ ${t("Was")}: ${escapeText(formatWhen(visit.startsAt, false, locale))}`,
        `✅ ${t("Now")}: ${escapeText(formatWhen(start, false, locale))}`,
        "",
        t("The new time is awaiting confirmation."),
      ].join("\n"),
      { buttons: [[{ text: `📅 ${t("Add to Google Calendar")}`, url: calendar }], linkButton(`📋 ${t("My bookings")}`, "/dashboard/appointments")].filter((row) => row.length) },
      edit,
    );

    return "moved";
  }

  return "ignored";
}
