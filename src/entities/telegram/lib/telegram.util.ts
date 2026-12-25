import { googleCalendarUrl } from "@/shared/utils/calendar-link.util";

import { LOCALE_TAGS, type Locale, type TFunction } from "@/shared/i18n";

export type BotCommand =
  | { cmd: "start"; token?: string }
  | { cmd: "help" | "visits" | "stop" | "status" | "move" | "language" }
  | { cmd: "auto"; action: "show" | "off" | "on" | "set"; everyDays?: number; time?: string }
  | { cmd: "unknown" };

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export function parseCommand(text: string): BotCommand {
  const [head = "", ...rest] = text.trim().split(/\s+/);
  const name = head.replace(/^\//, "").split("@")[0].toLowerCase();
  if (!head.startsWith("/")) return { cmd: "unknown" };
  if (name === "start") return { cmd: "start", token: rest[0] && TOKEN.test(rest[0]) ? rest[0] : undefined };
  if (name === "help" || name === "visits" || name === "stop" || name === "status" || name === "move" || name === "language") return { cmd: name };
  if (name === "lang") return { cmd: "language" };
  if (name === "reschedule") return { cmd: "move" };

  if (name === "auto") {
    const arg = rest[0]?.toLowerCase();
    if (!arg) return { cmd: "auto", action: "show" };
    if (arg === "off" || arg === "turn off") return { cmd: "auto", action: "off" };
    if (arg === "on" || arg === "turn on") return { cmd: "auto", action: "on" };
    const every = Number(arg);
    if (Number.isInteger(every) && rest[1]) return { cmd: "auto", action: "set", everyDays: every, time: rest[1] };

    return { cmd: "unknown" };
  }

  return { cmd: "unknown" };
}

interface IVisit { id: string; startsAt: Date; status: string }

export function visitsToRemind<T extends IVisit>(visits: T[], now: Date, alreadySent: Set<string>, windowHours = 36) {
  const until = now.getTime() + windowHours * 3_600_000;

  return visits
    .filter((v) => v.status !== "cancelled" && v.status !== "completed" && v.status !== "no_show")
    .filter((v) => v.startsAt.getTime() > now.getTime() && v.startsAt.getTime() <= until)
    .filter((v) => !alreadySent.has(`visit:${v.id}`))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

export function bookReminderKey(input: { userId: string; daysLeft: number; hasUpcoming: boolean; autoEnabled: boolean; dueKey: string }) {
  if (input.hasUpcoming || input.autoEnabled) return null;
  if (input.daysLeft > 2) return null;
  if (input.daysLeft > 0) return { key: `book-soon:${input.userId}:${input.dueKey}`, kind: "soon" as const };
  const week = Math.floor(-input.daysLeft / 7);

  return { key: `book-due:${input.userId}:${input.dueKey}:${week}`, kind: "due" as const };
}

export const escapeText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function formatWhen(date: Date, withWeekday = true, locale: Locale = "uk") {
  return date.toLocaleString(LOCALE_TAGS[locale], { ...(withWeekday ? { weekday: "long" as const } : {}), day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

export function visitText(visit: { serviceName: string; startsAt: Date; master?: string; away?: boolean }, t: TFunction, locale: Locale = "uk") {
  return [
    `🔔 <b>${t("Visit reminder")}</b>`,
    "",
    `🌿 <b>${escapeText(t(visit.serviceName))}</b>`,
    `🗓 ${escapeText(formatWhen(visit.startsAt, true, locale))}`,
    visit.master ? `👤 ${t("Master")}: ${escapeText(t(visit.master))}` : "",
    "",
    visit.away ? `⚠️ ${t("The master is away on this day. Move the booking or choose another master on the site.")}` : t("Can't make it? Move the booking with the button below."),
  ]
    .filter((line, index, all) => line !== "" || all[index - 1] !== "")
    .join("\n");
}

const commands = (t: TFunction) =>
  [
    `<b>${t("Commands")}</b>`,
    `📅 /visits - ${t("upcoming visits")}`,
    `🔁 /move - ${t("move a booking")}`,
    `🤖 /auto - ${t("auto-booking and its schedule")}`,
    `🌐 /language - ${t("bot language")}`,
    `❓ /help - ${t("this help")}`,
    `🛑 /stop - ${t("disconnect Telegram")}`,
  ].join("\n");

export const botTexts = (t: TFunction) => ({
  welcome: [
    `🌿 <b>${t("Welcome to Calma!")}</b>`,
    "",
    t("I remind you about visits, tell you when it is time to book, and help you manage bookings right in the chat."),
    "",
    `<b>${t("How to start")}</b>`,
    `1️⃣ ${t("Open your account and the Reminders page")}`,
    `2️⃣ ${t("Press \"Connect Telegram\"")}`,
    `3️⃣ ${t("Come back here and press \"Start\"")}`,
    "",
    `🌐 ${t("Bot language: /language")}`,
  ].join("\n"),
  linked: [`✅ <b>${t("All set, your account is connected!")}</b>`, "", t("From now on I will:"), `🔔 ${t("remind you about a visit a day before")}`, `💡 ${t("tell you when it is time to book")}`, `🔁 ${t("help you move a booking")}`, "", commands(t)].join("\n"),
  badToken: `⚠️ <b>${t("The link is invalid or has expired.")}</b>\n${t("Create a new one on the Reminders page in your account.")}`,
  stopped: `👋 ${t("Reminders are off and your account is disconnected. You can connect again in your account.")}`,
  notLinked: `🔒 ${t("Your account is not connected yet. Open Reminders in your account and press \"Connect Telegram\".")}`,
  help: [
    commands(t),
    "",
    `<b>${t("Auto-booking")}</b>`,
    `<code>/auto 20 18:00</code> - ${t("every 20 days at 18:00")}`,
    `<code>/auto off</code> - ${t("turn off")}`,
    `<code>/auto on</code> - ${t("turn on")}`,
  ].join("\n"),
  noVisits: `📭 ${t("You have no upcoming visits.")}`,
  nothingToMove: `📭 ${t("There are no bookings that can be moved.")}`,
  unknown: `🤔 ${t("I didn't get that command. Send /help.")}`,
  noAutoSetup: `🤖 ${t("Auto-booking is not set up yet. Choose a service on the Reminders page in your account, then you can change the schedule here.")}`,
  language: `🌐 <b>${t("Choose the bot language")}</b>`,
  languageSet: `✅ ${t("Language changed.")}`,
});

export { googleCalendarUrl };
