"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Gift, Minus, Plus, Wallet, X } from "lucide-react";
import { MAX_ORDER_QTY } from "@/entities/shop/client";
import { buyProductAction, cancelOrderAction, claimGiftAction } from "../api/shop.actions";

function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  function run(action: () => Promise<{ ok: true; redirect?: string } | { ok: false; error: string }>, success: string) {
    setMessage(undefined);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      if (result.redirect) return router.push(result.redirect);
      setMessage({ ok: true, text: success });
      router.refresh();
    });
  }
  return { pending, message, run };
}

function Message({ message }: { message?: { ok: boolean; text: string } }) {
  if (!message) return null;
  return <p className={message.ok ? "text-xs font-medium text-brand" : "text-xs text-danger"}>{message.text}</p>;
}

// component
export function BuyProductButtons({ productId, price, stock, walletBalance }: { productId: string; price: number; stock: number; walletBalance: number }) {
  const [quantity, setQuantity] = useState(1);
  const { pending, message, run } = useAction();
  if (stock <= 0) return <p className="text-sm text-muted">Немає в наявності</p>;
  const total = price * quantity;
  const max = Math.min(MAX_ORDER_QTY, stock);
  const buy = (method: "wallet" | "card") => run(() => buyProductAction({ productId, quantity, method }), "Замовлено! Заберіть у центрі під час візиту.");
  // return
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center rounded-full border border-border">
          <button className="p-2 disabled:opacity-40" aria-label="Менше" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
            <Minus className="size-3.5" />
          </button>
          <span className="w-6 text-center text-sm tabular-nums">{quantity}</span>
          <button className="p-2 disabled:opacity-40" aria-label="Більше" disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
            <Plus className="size-3.5" />
          </button>
        </div>
        <span className="text-sm font-semibold">{total} ₴</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-primary px-2 text-sm" disabled={pending || walletBalance < total} onClick={() => buy("wallet")} title={walletBalance < total ? `У гаманці ${walletBalance} ₴` : undefined}>
          <Wallet className="size-4" /> Гаманець
        </button>
        <button className="btn-outline px-2 text-sm" disabled={pending} onClick={() => buy("card")}>
          <CreditCard className="size-4" /> Карткою
        </button>
      </div>
      <Message message={message} />
    </div>
  );
}

export function ClaimGiftButton({ milestone, productId }: { milestone: number; productId: string }) {
  const { pending, message, run } = useAction();
  // return
  return (
    <div className="space-y-1">
      <button className="btn-primary w-full text-sm" disabled={pending} onClick={() => run(() => claimGiftAction({ milestone, productId }), "Подарунок оформлено!")}>
        <Gift className="size-4" /> Обрати подарунком
      </button>
      <Message message={message} />
    </div>
  );
}

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const { pending, message, run } = useAction();
  // return
  return (
    <div className="flex flex-col items-end gap-1">
      <button className="inline-flex items-center gap-1 text-xs text-muted hover:text-danger" disabled={pending} onClick={() => run(() => cancelOrderAction({ orderId }), "Скасовано")}>
        <X className="size-3.5" /> Скасувати
      </button>
      <Message message={message} />
    </div>
  );
}
