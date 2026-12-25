import type { FC } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { canRetryPayment, settlementNotice } from "@/features/checkout";
import type { PaymentOutcome, PaymentRow } from "@/entities/payment";
import { RetryPaymentComponent } from "@/modules/pay/elements/retry-payment";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n/locales.constants";
import { Card } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { payment: PaymentRow; outcome: PaymentOutcome; title: string }

// component
const PaymentReceiptComponent: FC<Readonly<IProps>> = async (props) => {
  const { payment, outcome, title } = props;
  const t = await getT();
  const locale = await getLocale();
  const paid = outcome === "paid";
  const notice = settlementNotice(payment.purpose, outcome, payment.amount);
  const canRetry = await canRetryPayment(payment);
  const Icon = paid ? CircleCheck : CircleAlert;

  const rows = [
    { label: "Purpose", value: t(title) },
    { label: paid ? "Paid amount" : "Amount due", value: formatPrice(payment.amount) },
    { label: "Payment card", value: payment.cardMask },
    { label: "Payment time", value: formatDateTime(payment.paidAt ?? payment.createdAt, LOCALE_TAGS[locale]) },
    { label: "Payment number", value: payment.id.slice(0, 8).toUpperCase() },
    { label: "Reason", value: paid ? null : t(payment.failureReason) },
  ].filter((row) => row.value);

  // return
  return (
    <Card as="section" className="mx-auto max-w-md space-y-5">
      <div className="flex items-start gap-3" role="status">
        <Icon className={cn("mt-0.5 size-7 shrink-0", paid ? "text-brand" : "text-danger")} />

        <div className="space-y-1">
          <p className="text-xl font-semibold">{t(notice.title)}</p>
          <p className="text-sm text-muted">{paid ? t("Payment received.") : t("No money was charged.")}</p>
        </div>
      </div>

      <dl className="divide-y divide-border text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">{t(row.label)}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>

      {canRetry && <RetryPaymentComponent paymentId={payment.id} />}

      <Link href={notice.link} className={cn(canRetry ? "btn-outline" : "btn-primary", "w-full")}>
        {t(notice.linkLabel)}
      </Link>
    </Card>
  );
};

export default PaymentReceiptComponent;
