import type { FC } from "react";
import Link from "next/link";
import type { PaymentOutcome, PaymentRow } from "@/entities/payment";
import { canRetryPayment, settlementNotice } from "@/features/checkout";
import { PaperReceiptComponent } from "@/modules/pay/elements/paper-receipt";
import { STAMPS } from "@/modules/pay/elements/payment-result/payment-result.constants";
import { RetryPaymentComponent } from "@/modules/pay/elements/retry-payment";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n/locales.constants";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { payment: PaymentRow; outcome: PaymentOutcome; title: string }

// component
const PaymentResultComponent: FC<Readonly<IProps>> = async (props) => {
  const { payment, outcome, title } = props;
  const t = await getT();
  const locale = await getLocale();
  const paid = outcome === "paid";
  const notice = settlementNotice(payment.purpose, outcome, payment.amount);
  const canRetry = await canRetryPayment(payment);

  const rows = [
    { label: t("Purpose"), value: t(title) },
    { label: t("Payment card"), value: payment.cardMask ?? "" },
    { label: t("Payment time"), value: formatDateTime(payment.paidAt ?? payment.createdAt, LOCALE_TAGS[locale]) },
    { label: t("Payment number"), value: payment.id.slice(0, 8).toUpperCase() },
    { label: t("Reason"), value: paid ? "" : t(payment.failureReason) },
  ].filter((row) => row.value);

  // return
  return (
    <div className="mx-auto max-w-sm">
      <PaperReceiptComponent
        heading={t(notice.title)}
        rows={rows}
        totalLabel={t(paid ? "Paid amount" : "Amount due")}
        total={formatPrice(payment.amount)}
        stamp={{ text: t(STAMPS[outcome]), good: paid }}
      >
        {!paid && <p className="pb-2 text-center text-sm text-muted">{t("No money was charged.")}</p>}
        {canRetry && <RetryPaymentComponent paymentId={payment.id} />}

        <Link href={notice.link} className={cn(canRetry ? "btn-outline" : "btn-primary", "w-full")}>
          {t(notice.linkLabel)}
        </Link>
      </PaperReceiptComponent>
    </div>
  );
};

export default PaymentResultComponent;
