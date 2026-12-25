import { NextResponse } from "next/server";
import { gatewayFor, getPaymentByRef, normalizeProvider } from "@/entities/payment";
import { syncPayment } from "@/features/checkout";
import { withErrorHandling } from "@/shared/utils/route-handler.util";

export const dynamic = "force-dynamic";

// constant
const MAX_BODY = 64_000;

// interface
interface IContext { params: Promise<{ provider: string }> }

export const POST = withErrorHandling(async (request: Request, context: IContext) => {
  const provider = normalizeProvider((await context.params).provider);
  const gateway = provider && process.env.MONOBANK_TOKEN ? gatewayFor(provider) : null;
  if (!provider || !gateway) return NextResponse.json({ ok: false }, { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return NextResponse.json({ ok: false }, { status: 413 });
  const body = await request.text();
  if (body.length > MAX_BODY) return NextResponse.json({ ok: false }, { status: 413 });
  const ref = await gateway.readWebhook(body, request.headers);
  if (!ref) return NextResponse.json({ ok: false }, { status: 401 });
  const payment = await getPaymentByRef(provider, ref);
  if (payment) await syncPayment(payment, gateway);

  return NextResponse.json({ ok: true });
});
