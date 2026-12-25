import { ensureWebhook } from "@/shared/services/telegram/webhook.service";
import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { NextResponse } from "next/server";
import { secretsMatch } from "@/entities/telegram";
import { reconcilePayments } from "@/features/checkout";
import { runDaily } from "@/features/reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const GET = withErrorHandling(async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET is not configured" }, { status: 503 });
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secretsMatch(bearer, secret)) return NextResponse.json({ ok: false }, { status: 401 });
  const webhook = await ensureWebhook();
  const payments = await reconcilePayments();
  const summary = await runDaily();

  return NextResponse.json({ ok: true, ...summary, payments, webhook });
});
