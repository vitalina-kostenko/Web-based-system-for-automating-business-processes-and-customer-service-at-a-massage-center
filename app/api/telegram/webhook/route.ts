import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { NextResponse } from "next/server";
import { secretsMatch } from "@/entities/telegram";
import { handleUpdate, type ITelegramUpdate } from "@/features/reminders";
import { sendTelegram } from "@/shared/services/telegram/telegram.service";

export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (request: Request) => {
  if (!secretsMatch(request.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let update: ITelegramUpdate;

  try {
    update = (await request.json()) as ITelegramUpdate;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    await handleUpdate(update, sendTelegram);
  } catch (error) {
    console.error("[telegram] webhook failed", error);
  }

  return NextResponse.json({ ok: true });
});
