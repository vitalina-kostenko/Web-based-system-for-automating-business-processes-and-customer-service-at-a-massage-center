"use client";

import { useState, type FC } from "react";
import { CreditCard, Minus, Plus, Wallet } from "lucide-react";
import { MAX_ORDER_QTY } from "@/entities/shop/client";
import { buyProductAction } from "@/features/shop/api/shop.actions";
import { useT } from "@/shared/i18n";
import { useShopAction } from "@/modules/shop/use-shop-action.hook";
import { FormMessageComponent } from "@/shared/components/form-message";

// interface
interface IProps { productId: string; price: number; stock: number; walletBalance: number }

// component
const BuyProductButtonsComponent: FC<Readonly<IProps>> = (props) => {
  const { productId, price, stock, walletBalance } = props;
  const t = useT();
  const [quantity, setQuantity] = useState(1);
  const { pending, message, run } = useShopAction();
  if (stock <= 0) return <p className="text-sm text-muted">{t("Out of stock")}</p>;
  const total = price * quantity;
  const max = Math.min(MAX_ORDER_QTY, stock);
  const buy = (method: "wallet" | "card") => run(() => buyProductAction({ productId, quantity, method }), t("Ordered! Pick it up at the centre during your visit."));

  // return
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center rounded-full border border-border">
          <button className="rounded-full p-2 transition-colors hover:bg-soft disabled:opacity-40" aria-label={t("Less")} disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
            <Minus className="size-3.5" />
          </button>
          <span className="w-6 text-center text-sm tabular-nums">{quantity}</span>
          <button className="rounded-full p-2 transition-colors hover:bg-soft disabled:opacity-40" aria-label={t("More")} disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
            <Plus className="size-3.5" />
          </button>
        </div>
        <span className="text-sm font-semibold">{total} ₴</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-primary px-2 text-sm" disabled={pending || walletBalance < total} onClick={() => buy("wallet")} title={walletBalance < total ? t("{walletBalance} ₴ in your wallet", { walletBalance }) : undefined}>
          <Wallet className="size-4" /> {t("Wallet")}</button>
        <button className="btn-outline px-2 text-sm" disabled={pending} onClick={() => buy("card")}>
          <CreditCard className="size-4" /> {t("By card")}</button>
      </div>
      <FormMessageComponent message={message} size="xs" />
    </div>
  );
};

export default BuyProductButtonsComponent;
