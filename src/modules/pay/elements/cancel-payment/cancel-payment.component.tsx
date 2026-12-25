"use client";

import { useState, useTransition, type FC } from "react";
import { cancelPaymentAction } from "@/features/checkout/api/checkout.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { paymentId: string }

// component
const CancelPaymentComponent: FC<Readonly<IProps>> = (props) => {
  const { paymentId } = props;
  const t = useT();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const cancel = () =>
    startTransition(async () => {
      setError("");
      const result = await cancelPaymentAction({ paymentId });
      if (!result.ok) setError(result.error);
    });

  // return
  return (
    <div className="space-y-2">
      <button type="button" className="btn-ghost w-full" disabled={pending} onClick={cancel}>
        {t("Cancel payment")}
      </button>

      {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}
    </div>
  );
};

export default CancelPaymentComponent;
