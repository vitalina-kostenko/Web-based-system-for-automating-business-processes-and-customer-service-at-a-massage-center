"use client";

import { useState, useTransition, type FC } from "react";
import { ExternalLink } from "lucide-react";
import { openInvoiceAction } from "@/features/checkout/api/checkout.actions";
import { CancelPaymentComponent } from "@/modules/pay/elements/cancel-payment";
import { CardFaceComponent } from "@/modules/pay/elements/card-face";
import { PaperReceiptComponent } from "@/modules/pay/elements/paper-receipt";
import { DEFAULT_TONE } from "@/modules/pay/elements/test-wallet/test-wallet.constants";
import { useT } from "@/shared/i18n";
import { AutoRefresh } from "@/shared/ui";
import { formatPrice } from "@/shared/utils/format.util";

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
  const problem = error || failureReason;

  const open = () =>
    startTransition(async () => {
      setError("");
      const result = await openInvoiceAction({ paymentId });
      if (!result.ok) return setError(result.error);
      window.location.assign(result.url);
    });

  // return
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-[1fr_320px]">
      {opened && <AutoRefresh seconds={5} />}

      <CardFaceComponent tone={DEFAULT_TONE} badge={t("Bank card")}>
        <div className="max-w-md space-y-3">
          <p className="text-2xl font-semibold">{t("You enter the card on the bank page")}</p>
          <p className="text-white/80">{t("You will enter the card details on the secure bank page. Calma does not see or store them.")}</p>
          {opened && !failureReason && <p className="text-white/80">{t("If you have already paid, the result will appear here by itself.")}</p>}
        </div>
      </CardFaceComponent>

      <PaperReceiptComponent heading={t("Your order")} rows={[{ label: t("Purpose"), value: t(title) }]} totalLabel={t("Amount due")} total={formatPrice(amount)}>
        {problem && <p role="alert" className="pb-1 text-sm text-danger">{t(problem)}</p>}

        <button type="button" className="btn-primary w-full" disabled={pending} onClick={open}>
          <ExternalLink className="size-4" /> {t("Go to the bank page")}
        </button>

        <CancelPaymentComponent paymentId={paymentId} />
      </PaperReceiptComponent>
    </div>
  );
};

export default BankCheckoutComponent;
