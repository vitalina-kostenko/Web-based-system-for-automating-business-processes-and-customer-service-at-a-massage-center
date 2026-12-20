"use client";

import { Gift } from "lucide-react";
import { claimGiftAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "@/features/shop/model/use-shop-action.hook";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { milestone: number; productId: string }

// component
function ClaimGiftButtonComponent({ milestone, productId }: IProps) {
  const t = useT();
  const { pending, message, run } = useShopAction();
  // return
  return (
    <div className="space-y-1">
      <button className="btn-primary w-full text-sm" disabled={pending} onClick={() => run(() => claimGiftAction({ milestone, productId }), t("Подарунок оформлено!"))}>
        <Gift className="size-4" /> {t("Обрати подарунком")}</button>
      <FormMessageComponent message={message} size="xs" />
    </div>
  );
}

export default ClaimGiftButtonComponent;
