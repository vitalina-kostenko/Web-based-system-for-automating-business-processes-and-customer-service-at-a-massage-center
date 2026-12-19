import { NextResponse } from "next/server";
import { secretsMatch } from "@/entities/telegram";
import { handleUpdate, type TelegramUpdate } from "@/features/reminders";
import { sendTelegram } from "@/shared/lib/telegram/telegram.service";

export const dynamic = "force-dynamic";

/** Вебхук Telegram. Захищений секретом із заголовка, який Telegram додає при setWebhook(secret_token). */
export async function POST(request: Request) {
  if (!secretsMatch(request.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  try {
    await handleUpdate(update, sendTelegram);
  } catch (error) {
    // Telegram повторює запит при помилці, тому віддаємо 200 і лише логуємо.
    console.error("[telegram] webhook failed", error);
  }
  return NextResponse.json({ ok: true });
}
