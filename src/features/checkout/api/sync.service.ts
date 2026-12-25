import {
  attachInvoice,
  gatewayFor,
  getPayment,
  isPaymentExpired,
  isPaymentGenuine,
  listPaymentsToReconcile,
  patchPendingPayment,
  PAYMENT_TTL_MS,
  UAH,
  type IPaymentGateway,
  type PaymentRow,
} from "@/entities/payment";
import { settleLatePayment, settlePayment } from "@/features/checkout/api/settle.service";
import { PAYMENT_TITLES } from "@/features/checkout/model/checkout.constants";
import { translate } from "@/shared/i18n";
import { audit } from "@/shared/services/audit/audit.service";
import { appUrl } from "@/shared/services/notify/app-url.util";

export async function closeIfExpired(payment: PaymentRow) {
  if (!isPaymentExpired(payment)) return payment;
  await patchPendingPayment(payment.id, { failureReason: "The payment time has expired" });
  await settlePayment(payment.id, "failed", { silent: true });

  return (await getPayment(payment.id)) ?? payment;
}

export async function openInvoice(payment: PaymentRow, gateway: IPaymentGateway | null = gatewayFor(payment.provider)) {
  if (!gateway || payment.status !== "pending") return null;
  if (!isPaymentGenuine(payment)) throw new Error("The payment does not match its seal");
  if (payment.pageUrl) return payment.pageUrl;
  const base = appUrl();
  if (!base) throw new Error("NEXT_PUBLIC_APP_URL is not set");

  const invoice = await gateway.createInvoice({
    reference: payment.id,
    amount: payment.amount,
    description: `Calma: ${translate("uk", PAYMENT_TITLES[payment.purpose])}`,
    returnUrl: `${base}/dashboard/pay/${payment.id}`,
    webhookUrl: `${base}/api/payments/${payment.provider}/webhook`,
  });

  if (await attachInvoice(payment.id, invoice)) return invoice.pageUrl;
  await gateway.removeInvoice(invoice.ref);

  return (await getPayment(payment.id))?.pageUrl ?? null;
}

export async function syncPayment(payment: PaymentRow, gateway: IPaymentGateway | null = gatewayFor(payment.provider)) {
  if (!gateway || !payment.providerRef || payment.status === "paid") return payment;
  const invoice = await gateway.getInvoice(payment.providerRef);

  if (invoice.state === "paid") {
    const matches = invoice.amount === payment.amount && invoice.currency === UAH && invoice.reference === payment.id;

    if (!matches) {
      console.error("[payment] invoice does not match the payment", payment.id);
      await audit({ id: payment.userId }, "payment.mismatch", { type: "payment", id: payment.id }, { expected: payment.amount, received: invoice.amount });

      return payment;
    }

    await patchPendingPayment(payment.id, { cardMask: invoice.cardMask, failureReason: null });
    const settled = await settlePayment(payment.id, "paid");
    if (!settled) await settleLatePayment(payment.id);
  }

  if (invoice.state === "declined") await patchPendingPayment(payment.id, { failureReason: "The bank declined the payment" });

  if (invoice.state === "expired") {
    await patchPendingPayment(payment.id, { failureReason: "The payment time has expired" });
    await settlePayment(payment.id, "failed");
  }

  return (await getPayment(payment.id)) ?? payment;
}

export async function cancelPayment(payment: PaymentRow, gateway: IPaymentGateway | null = gatewayFor(payment.provider)) {
  if (gateway && payment.providerRef) {
    try {
      await gateway.removeInvoice(payment.providerRef);
    } catch {
      return syncPayment(payment, gateway);
    }
  }

  await settlePayment(payment.id, "cancelled");

  return (await getPayment(payment.id)) ?? payment;
}

export async function reconcilePayments(now = new Date()) {
  const summary = { checked: 0, closed: 0, errors: 0 };

  for (const payment of await listPaymentsToReconcile(new Date(now.getTime() - PAYMENT_TTL_MS))) {
    summary.checked += 1;

    try {
      if (payment.pageUrl) {
        const synced = await syncPayment(payment);
        if (synced.status !== "pending") summary.closed += 1;
      } else if (await settlePayment(payment.id, "cancelled", { silent: true })) {
        summary.closed += 1;
      }
    } catch (error) {
      summary.errors += 1;
      console.error("[payment] reconcile failed", payment.id, error);
    }
  }

  return summary;
}
