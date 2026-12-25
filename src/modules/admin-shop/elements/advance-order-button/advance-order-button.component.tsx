"use client";

import type { FC } from "react";
import { advanceOrderAction } from "@/features/shop/api/shop.actions";
import { useActionToast } from "@/shared/hooks/action-toast.hook";
import { useT } from "@/shared/i18n";

// interface
interface IProps { orderId: string; to: "ready" | "completed"; label: string }

// component
const AdvanceOrderButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { orderId, to, label } = props;
  const t = useT();
  const { pending, run } = useActionToast();

  // return
  return (
    <button
      type="button"
      className="btn-outline px-3 py-1 text-xs"
      disabled={pending}
      onClick={() => run(() => advanceOrderAction({ orderId, to }), to === "ready" ? "The order is collected, the client is notified" : "The order is handed out")}
    >
      {t(label)}
    </button>
  );
};

export default AdvanceOrderButtonComponent;
