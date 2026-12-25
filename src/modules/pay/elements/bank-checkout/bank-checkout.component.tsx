"use client";

import { useState, useTransition, type FC } from "react";
import { ExternalLink } from "lucide-react";
import { openInvoiceAction } from "@/features/checkout/api/checkout.actions";
import { CancelPaymentComponent } from "@/modules/pay/elements/cancel-payment";
import { PaymentSummaryComponent } from "@/modules/pay/elements/payment-summary";
import { useT } from "@/shared/i18n";
import { AutoRefresh, Card } from "@/shared/ui";

// interface
interface IProps {
  paymentId: string;
  title: string;
  amount: number;
  opened: boolean;
  failureReason: string | null;
}

// component
const BankCheckoutComponent: FC<Readonly<IProps>> = (props) => {
  const { paymentId, title, amount, opened, failureReason } = props;
  const t = useT();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const open = () =>
    startTransition(async () => {
      setError("");
      const result = await openInvoiceAction({ paymentId });
      if (!result.ok) return setError(result.error);
      window.location.assign(result.url);
    });

  // return
  return (
    <Card as="section" className="mx-auto max-w-md space-y-5">
      {opened && <AutoRefresh seconds={5} />}
      <PaymentSummaryComponent title={title} amount={amount} />

      <p className="text-sm text-muted">
        {t("You will enter the card details on the secure bank page. Calma does not see or store them.")}
      </p>

      {failureReason && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{t(failureReason)}</p>}
      {opened && !failureReason && <p className="text-sm">{t("If you have already paid, the result will appear here by itself.")}</p>}

      <button type="button" className="btn-primary w-full" disabled={pending} onClick={open}>
        <ExternalLink className="size-4" /> {t("Go to the bank page")}
      </button>

      {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}
      <CancelPaymentComponent paymentId={paymentId} />
    </Card>
  );
};

export default BankCheckoutComponent;
