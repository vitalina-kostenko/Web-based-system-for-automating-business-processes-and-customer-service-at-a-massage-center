"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { retryPaymentAction } from "@/features/checkout/api/checkout.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { paymentId: string }

// component
const RetryPaymentComponent: FC<Readonly<IProps>> = (props) => {
  const { paymentId } = props;
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const retry = () =>
    startTransition(async () => {
      setError("");
      const result = await retryPaymentAction({ paymentId });
      if (!result.ok) return setError(result.error);
      router.push(result.url);
    });

  // return
  return (
    <div className="space-y-2">
      <button type="button" className="btn-primary w-full" disabled={pending} onClick={retry}>
        {t("Try again")}
      </button>

      {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}
    </div>
  );
};

export default RetryPaymentComponent;
