"use client";

import type { FC } from "react";
import { X } from "lucide-react";
import { cancelOrderAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "@/modules/shop/use-shop-action.hook";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { orderId: string }

// component
const CancelOrderButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { orderId } = props;
  const t = useT();
  const { pending, message, run } = useShopAction();

  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <button className="inline-flex items-center gap-1 text-xs text-muted hover:text-danger" disabled={pending} onClick={() => run(() => cancelOrderAction({ orderId }), t("Cancelled"))}>
        <X className="size-3.5" /> {t("Cancel")}</button>
      <FormMessageComponent message={message} size="xs" />
    </div>
  );
};

export default CancelOrderButtonComponent;
