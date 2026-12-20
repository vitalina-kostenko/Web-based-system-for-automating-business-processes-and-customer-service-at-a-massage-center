"use client";

import { X } from "lucide-react";
import { cancelOrderAction } from "../api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "../model/use-shop-action.hook";
import { FormMessage } from "@/shared/components/form-message";

// component
export function CancelOrderButton({ orderId }: { orderId: string }) {
  const t = useT();
  const { pending, message, run } = useShopAction();
  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <button className="inline-flex items-center gap-1 text-xs text-muted hover:text-danger" disabled={pending} onClick={() => run(() => cancelOrderAction({ orderId }), t("Скасовано"))}>
        <X className="size-3.5" /> {t("Скасувати")}</button>
      <FormMessage message={message} size="xs" />
    </div>
  );
}
