import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { makeT } from "@/shared/i18n/translate.util";
import { appUrl } from "@/shared/services/notify/app-url.util";

export const dynamic = "force-dynamic";

// constant
const NO_STORE = { "Cache-Control": "no-store" };
const BOT_COMMANDS = [
  { command: "visits", description: "📅 Найближчі візити" },
  { command: "move", description: "🔁 Перенести запис" },
  { command: "auto", description: "🤖 Автозапис" },
  { command: "language", description: "🌐 Мова бота" },
  { command: "help", description: "❓ Усі команди" },
  { command: "stop", description: "🛑 Відключити Telegram" },
];
const BOT_DESCRIPTION = "Calma - масажний центр. Нагадую про візити, підказую, коли час записатись, і допомагаю перенести запис прямо тут. Щоб підключити, відкрийте в кабінеті «Нагадування».";
const BOT_SHORT_DESCRIPTION = "Нагадування про візити і перенесення записів Calma";
// English is the default; Telegram shows uk and ru to users whose app uses those languages.
const PROFILE_LANGUAGES = [
  { code: undefined, locale: "en" },
  { code: "uk", locale: "uk" },
  { code: "ru", locale: "ru" },
] as const;

// utils
async function callTelegram(method: string, body?: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  return (await response.json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: Record<string, unknown> };
}

async function guard() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false }, { status: 403, headers: NO_STORE });
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false, error: "Не задано TELEGRAM_BOT_TOKEN або TELEGRAM_WEBHOOK_SECRET" }, { status: 503, headers: NO_STORE });
  }
  return null;
}

/** Shows where the bot webhook points now (admin only; the token and secret are never returned). */
export const GET = withErrorHandling(async () => {
  const denied = await guard();
  if (denied) return denied;
  const info = await callTelegram("getWebhookInfo");
  const { url, pending_update_count, last_error_message, last_error_date } = info.result ?? {};
  return NextResponse.json({ ok: Boolean(info.ok), url, pending_update_count, last_error_message, last_error_date }, { headers: NO_STORE });
});

/** Registers the webhook on this site's address using the server-side token and secret (admin only). */
export const POST = withErrorHandling(async () => {
  const denied = await guard();
  if (denied) return denied;
  const base = appUrl();
  if (!base.startsWith("https://")) {
    return NextResponse.json({ ok: false, error: "NEXT_PUBLIC_APP_URL має бути https-адресою сайту" }, { status: 400, headers: NO_STORE });
  }
  const url = `${base}/api/telegram/webhook`;
  const result = await callTelegram("setWebhook", {
    url,
    secret_token: process.env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message", "callback_query"],
  });
  // The bot's profile: the command menu and the texts people see before pressing Start.
  const profile = result.ok
    ? await Promise.all([
        ...PROFILE_LANGUAGES.flatMap(({ code, locale }) => {
          const t = makeT(locale);
          const extra = code ? { language_code: code } : {};
          return [
            callTelegram("setMyCommands", { commands: BOT_COMMANDS.map((c) => ({ ...c, description: t(c.description) })), ...extra }),
            callTelegram("setMyDescription", { description: t(BOT_DESCRIPTION), ...extra }),
            callTelegram("setMyShortDescription", { short_description: t(BOT_SHORT_DESCRIPTION), ...extra }),
          ];
        }),
        callTelegram("setChatMenuButton", { menu_button: { type: "commands" } }),
      ])
    : [];
  return NextResponse.json(
    { ok: Boolean(result.ok), url, description: result.description, profile: profile.map((step) => Boolean(step.ok)) },
    { status: result.ok ? 200 : 502, headers: NO_STORE },
  );
});
