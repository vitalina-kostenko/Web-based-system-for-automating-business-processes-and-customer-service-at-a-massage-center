
export type SendResult = { ok: true; mocked?: boolean } | { ok: false; error: string; blocked?: boolean };
/** An inline button under a message: either a callback the bot handles or a link. */
export type Button = { text: string; data?: string; url?: string };
export type SendOptions = {
  /** The text uses Telegram HTML (<b>, <i>, <a>); dynamic values must be escaped with escapeHtml. */
  html?: boolean;
  buttons?: Button[][];
  /** Edit this message instead of sending a new one (used while a person taps through a menu). */
  edit?: number;
};
export type Sender = (chatId: string, text: string, options?: SendOptions) => Promise<SendResult>;
export type Answerer = (callbackId: string, text?: string) => Promise<void>;

export const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const mock = () => process.env.TELEGRAM_MOCK === "1" || (process.env.NODE_ENV !== "production" && !process.env.TELEGRAM_BOT_TOKEN);
export const isTelegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN) || mock();
export const botUsername = () => (process.env.TELEGRAM_BOT_USERNAME ?? "").replace(/^@/, "");

export const outbox: { chatId: string; text: string; buttons?: Button[][] }[] = [];

export const sendTelegram: Sender = async (chatId, text, options = {}) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || process.env.TELEGRAM_MOCK === "1") {
    if (!mock()) return { ok: false, error: "TELEGRAM_BOT_TOKEN не налаштовано" };
    outbox.push({ chatId, text, ...(options.buttons ? { buttons: options.buttons } : {}) });
    console.log(`[telegram] -> ${chatId}: ${text.replace(/\n/g, " | ")}`);
    return { ok: true, mocked: true };
  }
  try {
    const markup = options.buttons?.length
      ? { inline_keyboard: options.buttons.map((row) => row.map((button) => (button.url ? { text: button.text, url: button.url } : { text: button.text, callback_data: button.data ?? "noop" }))) }
      : undefined;
    const response = await fetch(`https://api.telegram.org/bot${token}/${options.edit ? "editMessageText" : "sendMessage"}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        ...(options.edit ? { message_id: options.edit } : {}),
        text,
        disable_web_page_preview: true,
        ...(options.html ? { parse_mode: "HTML" } : {}),
        ...(markup ? { reply_markup: markup } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return { ok: true };
    return { ok: false, error: `telegram ${response.status}`, blocked: response.status === 403 || (response.status === 400 && !options.edit) };
  } catch {
    return { ok: false, error: "network" };
  }
};

/** Stops the loading spinner on a tapped inline button. */
export const answerCallback: Answerer = async (callbackId, text) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || process.env.TELEGRAM_MOCK === "1") return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackId, ...(text ? { text } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // The spinner stops by itself after a few seconds.
  }
};
