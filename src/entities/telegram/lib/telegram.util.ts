
export type BotCommand =
  | { cmd: "start"; token?: string }
  | { cmd: "help" | "visits" | "stop" | "status" | "move" }
  | { cmd: "auto"; action: "show" | "off" | "on" | "set"; everyDays?: number; time?: string }
  | { cmd: "unknown" };

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export function parseCommand(text: string): BotCommand {
  const [head = "", ...rest] = text.trim().split(/\s+/);
  const name = head.replace(/^\//, "").split("@")[0].toLowerCase();
  if (!head.startsWith("/")) return { cmd: "unknown" };
  if (name === "start") return { cmd: "start", token: rest[0] && TOKEN.test(rest[0]) ? rest[0] : undefined };
  if (name === "help" || name === "visits" || name === "stop" || name === "status" || name === "move") return { cmd: name };
  if (name === "reschedule") return { cmd: "move" };
  if (name === "auto") {
    const arg = rest[0]?.toLowerCase();
    if (!arg) return { cmd: "auto", action: "show" };
    if (arg === "off" || arg === "вимкнути") return { cmd: "auto", action: "off" };
    if (arg === "on" || arg === "увімкнути") return { cmd: "auto", action: "on" };
    const every = Number(arg);
    if (Number.isInteger(every) && rest[1]) return { cmd: "auto", action: "set", everyDays: every, time: rest[1] };
    return { cmd: "unknown" };
  }
  return { cmd: "unknown" };
}

export function googleCalendarUrl(event: { title: string; startsAt: Date; endsAt: Date; details?: string; location?: string }) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.startsAt)}/${stamp(event.endsAt)}`,
  });
  if (event.details) params.set("details", event.details);
  if (event.location) params.set("location", event.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

type Visit = { id: string; startsAt: Date; status: string };

export function visitsToRemind<T extends Visit>(visits: T[], now: Date, alreadySent: Set<string>, windowHours = 36) {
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

export function formatWhen(date: Date, withWeekday = true) {
  return date.toLocaleString("uk-UA", { ...(withWeekday ? { weekday: "long" as const } : {}), day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

/** Telegram HTML for the reminder about a visit; every dynamic value is escaped. */
export function visitText(visit: { serviceName: string; startsAt: Date; master?: string }) {
  return [
    "🔔 <b>Нагадування про візит</b>",
    "",
    `🌿 <b>${escapeText(visit.serviceName)}</b>`,
    `🗓 ${escapeText(formatWhen(visit.startsAt))}`,
    visit.master ? `👤 Майстер: ${escapeText(visit.master)}` : "",
    "",
    "Не виходить прийти? Перенесіть запис однією кнопкою нижче.",
  ]
    .filter((line, index, all) => line !== "" || all[index - 1] !== "")
    .join("\n");
}

const commands = [
  "<b>Команди</b>",
  "📅 /visits - найближчі візити",
  "🔁 /move - перенести запис",
  "🤖 /auto - автозапис і його розклад",
  "❓ /help - ця підказка",
  "🛑 /stop - відключити Telegram",
].join("\n");

export const botTexts = {
  welcome: [
    "🌿 <b>Вітаю в Calma!</b>",
    "",
    "Я нагадую про візити, підказую, коли час записатись, і допомагаю керувати записами просто в чаті.",
    "",
    "<b>Як почати</b>",
    "1️⃣ Відкрийте кабінет і сторінку «Нагадування»",
    "2️⃣ Натисніть «Підключити Telegram»",
    "3️⃣ Поверніться сюди й натисніть «Старт»",
  ].join("\n"),
  linked: [
    "✅ <b>Готово, акаунт підключено!</b>",
    "",
    "Тепер я:",
    "🔔 нагадаю про візит за добу",
    "💡 підкажу, коли час записатись",
    "🔁 допоможу перенести запис",
    "",
    commands,
  ].join("\n"),
  badToken: "⚠️ <b>Посилання недійсне або застаріло.</b>\nСтворіть нове на сторінці «Нагадування» в кабінеті.",
  stopped: "👋 Нагадування вимкнено, акаунт відключено. Підключити знову можна в кабінеті.",
  notLinked: "🔒 Акаунт ще не підключено. Відкрийте в кабінеті «Нагадування» і натисніть «Підключити Telegram».",
  help: [
    commands,
    "",
    "<b>Автозапис</b>",
    "<code>/auto 20 18:00</code> - кожні 20 днів о 18:00",
    "<code>/auto off</code> - вимкнути",
    "<code>/auto on</code> - увімкнути",
  ].join("\n"),
  noVisits: "📭 Майбутніх візитів немає.",
  nothingToMove: "📭 Немає записів, які можна перенести.",
  unknown: "🤔 Не зрозуміла команду. Напишіть /help.",
  noAutoSetup: "🤖 Автозапис ще не налаштовано. Оберіть послугу в кабінеті на сторінці «Нагадування», далі можна міняти розклад тут.",
};
