"use client";

import { Gift } from "lucide-react";
import { claimGiftAction } from "../api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "../model/use-shop-action.hook";
import { FormMessage } from "@/shared/components/form-message";

// component
export function ClaimGiftButton({ milestone, productId }: { milestone: number; productId: string }) {
  const t = useT();
  const { pending, message, run } = useShopAction();
  // return
  return (
    <div className="space-y-1">
      <button className="btn-primary w-full text-sm" disabled={pending} onClick={() => run(() => claimGiftAction({ milestone, productId }), t("Подарунок оформлено!"))}>
        <Gift className="size-4" /> {t("Обрати подарунком")}</button>
      <FormMessage message={message} size="xs" />
    </div>
  );
}
