// Чиста логіка Telegram-бота й нагадувань: розбір команд, тексти, вибір, кому що надіслати.

export type BotCommand =
  | { cmd: "start"; token?: string }
  | { cmd: "help" | "visits" | "stop" | "status" }
  | { cmd: "auto"; action: "show" | "off" | "on" | "set"; everyDays?: number; time?: string }
  | { cmd: "unknown" };

/** Токен для deep-link: лише символи, дозволені Telegram, до 64. */
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export function parseCommand(text: string): BotCommand {
  const [head = "", ...rest] = text.trim().split(/\s+/);
  const name = head.replace(/^\//, "").split("@")[0].toLowerCase();
  if (!head.startsWith("/")) return { cmd: "unknown" };
  if (name === "start") return { cmd: "start", token: rest[0] && TOKEN.test(rest[0]) ? rest[0] : undefined };
  if (name === "help" || name === "visits" || name === "stop" || name === "status") return { cmd: name };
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

/** Посилання «Додати в Google Календар» (шаблон події; час у UTC). */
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

/** Майбутні візити, про які ще не нагадували, у вікні найближчих годин. */
export function visitsToRemind<T extends Visit>(visits: T[], now: Date, alreadySent: Set<string>, windowHours = 36) {
  const until = now.getTime() + windowHours * 3_600_000;
  return visits
    .filter((v) => v.status !== "cancelled" && v.status !== "completed" && v.status !== "no_show")
    .filter((v) => v.startsAt.getTime() > now.getTime() && v.startsAt.getTime() <= until)
    .filter((v) => !alreadySent.has(`visit:${v.id}`))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/**
 * Нагадування «пора записатись»: завчасно (за 2 дні до рекомендованої дати) і далі раз на тиждень,
 * поки клієнт не запишеться. Нічого не надсилаємо, якщо вже є запис або ввімкнено автозапис.
 */
export function bookReminderKey(input: { userId: string; daysLeft: number; hasUpcoming: boolean; autoEnabled: boolean; dueKey: string }) {
  if (input.hasUpcoming || input.autoEnabled) return null;
  if (input.daysLeft > 2) return null;
  if (input.daysLeft > 0) return { key: `book-soon:${input.userId}:${input.dueKey}`, kind: "soon" as const };
  const week = Math.floor(-input.daysLeft / 7);
  return { key: `book-due:${input.userId}:${input.dueKey}:${week}`, kind: "due" as const };
}

export function visitText(visit: { serviceName: string; startsAt: Date; master?: string }, calendarUrl?: string) {
  const when = visit.startsAt.toLocaleString("uk-UA", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return [`Нагадування про візит: ${visit.serviceName}`, `Коли: ${when}`, visit.master ? `Майстер: ${visit.master}` : "", calendarUrl ? `Додати в Google Календар: ${calendarUrl}` : ""]
    .filter(Boolean)
    .join("\n");
}

export const botTexts = {
  welcome: "Привіт! Це бот Calma. Щоб підключити нагадування, відкрийте в кабінеті сторінку «Нагадування» і натисніть «Підключити Telegram».",
  linked: "Готово, акаунт підключено. Я нагадаю про візити й підкажу, коли час записатись. Команди: /visits, /auto, /stop, /help.",
  badToken: "Посилання недійсне або застаріло. Створіть нове на сторінці «Нагадування» в кабінеті.",
  stopped: "Нагадування вимкнено й акаунт відключено. Підключити знову можна в кабінеті.",
  notLinked: "Акаунт ще не підключено. Відкрийте в кабінеті «Нагадування» і натисніть «Підключити Telegram».",
  help: [
    "Команди:",
    "/visits — найближчі візити",
    "/auto — стан автозапису",
    "/auto 20 18:00 — записуватись кожні 20 днів о 18:00",
    "/auto off — вимкнути автозапис",
    "/stop — відключити Telegram",
  ].join("\n"),
  noVisits: "Майбутніх візитів немає.",
  unknown: "Не зрозуміла команду. Напишіть /help.",
  noAutoSetup: "Автозапис ще не налаштовано. Оберіть послугу в кабінеті на сторінці «Нагадування», далі можна міняти розклад тут.",
};
