import { appUrl } from "@/shared/services/notify/app-url.util";

// interface
interface ITelegramAnswer { ok?: boolean; description?: string; result?: Record<string, unknown> }

type Caller = (method: string, body?: Record<string, unknown>) => Promise<ITelegramAnswer>;

export type WebhookState = "ok" | "repaired" | "failed" | "skipped";

// constant
export const ALLOWED_UPDATES = ["message", "callback_query"];

// utils
const webhookUrl = (base: string) => `${base}/api/telegram/webhook`;

export const callTelegram: Caller = async (method, body) => {
  const response = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });

  return (await response.json().catch(() => ({}))) as ITelegramAnswer;
};

export async function registerWebhook(base: string, call: Caller = callTelegram) {
  const url = webhookUrl(base);
  const result = await call("setWebhook", { url, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ALLOWED_UPDATES });

  return { url, result };
}

export async function ensureWebhook(call: Caller = callTelegram, base = appUrl()): Promise<WebhookState> {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET || !base.startsWith("https://")) return "skipped";

  try {
    const info = await call("getWebhookInfo");
    if (!info.ok) return "failed";
    const allowed = Array.isArray(info.result?.allowed_updates) ? (info.result.allowed_updates as string[]) : [];
    if (info.result?.url === webhookUrl(base) && ALLOWED_UPDATES.every((kind) => allowed.includes(kind))) return "ok";
    const { result } = await registerWebhook(base, call);

    return result.ok ? "repaired" : "failed";
  } catch (error) {
    console.error("[telegram] webhook check failed", error instanceof Error ? error.name : "unknown");

    return "failed";
  }
}
