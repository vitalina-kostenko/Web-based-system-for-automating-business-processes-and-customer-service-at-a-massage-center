"use client";

import { useState } from "react";
import { CreditCard, Minus, Plus, Wallet } from "lucide-react";
import { MAX_ORDER_QTY } from "@/entities/shop/client";
import { buyProductAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "@/features/shop/model/use-shop-action.hook";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { productId: string; price: number; stock: number; walletBalance: number }

// component
function BuyProductButtonsComponent({ productId, price, stock, walletBalance }: IProps) {
  const t = useT();
  const [quantity, setQuantity] = useState(1);
  const { pending, message, run } = useShopAction();
  if (stock <= 0) return <p className="text-sm text-muted">{t("Немає в наявності")}</p>;
  const total = price * quantity;
  const max = Math.min(MAX_ORDER_QTY, stock);
  const buy = (method: "wallet" | "card") => run(() => buyProductAction({ productId, quantity, method }), t("Замовлено! Заберіть у центрі під час візиту."));
  // return
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center rounded-full border border-border">
          <button className="p-2 disabled:opacity-40" aria-label={t("Менше")} disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
            <Minus className="size-3.5" />
          </button>
          <span className="w-6 text-center text-sm tabular-nums">{quantity}</span>
          <button className="p-2 disabled:opacity-40" aria-label={t("Більше")} disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
            <Plus className="size-3.5" />
          </button>
        </div>
        <span className="text-sm font-semibold">{total} ₴</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-primary px-2 text-sm" disabled={pending || walletBalance < total} onClick={() => buy("wallet")} title={walletBalance < total ? t("У гаманці {walletBalance} ₴", { walletBalance }) : undefined}>
          <Wallet className="size-4" /> {t("Гаманець")}</button>
        <button className="btn-outline px-2 text-sm" disabled={pending} onClick={() => buy("card")}>
          <CreditCard className="size-4" /> {t("Карткою")}</button>
      </div>
      <FormMessageComponent message={message} size="xs" />
    </div>
  );
}

export default BuyProductButtonsComponent;
