// Відправка повідомлень у Telegram Bot API. Без TELEGRAM_BOT_TOKEN у розробці пише в консоль,
// у продакшені повертає помилку (нагадування просто не надсилаються).

export type SendResult = { ok: true; mocked?: boolean } | { ok: false; error: string; blocked?: boolean };
export type Sender = (chatId: string, text: string) => Promise<SendResult>;

const mock = () => process.env.TELEGRAM_MOCK === "1" || (process.env.NODE_ENV !== "production" && !process.env.TELEGRAM_BOT_TOKEN);
export const isTelegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN) || mock();
export const botUsername = () => (process.env.TELEGRAM_BOT_USERNAME ?? "").replace(/^@/, "");

export const outbox: { chatId: string; text: string }[] = [];

export const sendTelegram: Sender = async (chatId, text) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || process.env.TELEGRAM_MOCK === "1") {
    if (!mock()) return { ok: false, error: "TELEGRAM_BOT_TOKEN не налаштовано" };
    outbox.push({ chatId, text });
    console.log(`[telegram] -> ${chatId}: ${text.replace(/\n/g, " | ")}`);
    return { ok: true, mocked: true };
  }
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return { ok: true };
    // 403: користувач заблокував бота, 400 «chat not found»: чат більше не існує.
    return { ok: false, error: `telegram ${response.status}`, blocked: response.status === 403 || response.status === 400 };
  } catch {
    return { ok: false, error: "network" };
  }
};
