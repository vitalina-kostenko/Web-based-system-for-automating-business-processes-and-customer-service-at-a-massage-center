"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { advanceOrderAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { orderId: string; to: "ready" | "completed"; label: string }

// component
const AdvanceOrderButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { orderId, to, label } = props;
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  // return
  return (
    <span className="inline-flex flex-col items-end">
      <button
        className="btn-outline px-3 py-1 text-xs"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await advanceOrderAction({ orderId, to });
            if (!result.ok) setError(result.error);
            router.refresh();
          })
        }
      >
        {t(label)}
      </button>
      {error && <span className="text-xs text-danger">{t(error)}</span>}
    </span>
  );
};

export default AdvanceOrderButtonComponent;
