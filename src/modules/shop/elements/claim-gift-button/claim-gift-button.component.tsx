"use client";

import type { FC } from "react";
import { Gift } from "lucide-react";
import { claimGiftAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "@/modules/shop/use-shop-action.hook";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { milestone: number; productId: string }

// component
const ClaimGiftButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { milestone, productId } = props;
  const t = useT();
  const { pending, message, run } = useShopAction();

  // return
  return (
    <div className="space-y-1">
      <button className="btn-primary w-full text-sm" disabled={pending} onClick={() => run(() => claimGiftAction({ milestone, productId }), t("Gift claimed!"))}>
        <Gift className="size-4" /> {t("Choose as a gift")}</button>
      <FormMessageComponent message={message} size="xs" />
    </div>
  );
};

export default ClaimGiftButtonComponent;
