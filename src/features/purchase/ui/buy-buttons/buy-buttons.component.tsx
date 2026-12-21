"use client";

import { useState, useTransition, type FC } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Wallet } from "lucide-react";
import { buyPackageAction, buySupportAction } from "@/features/purchase/api/purchase.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";

// interface
interface IProps { target: { kind: "package"; packageId: string } | { kind: "support" }; walletBalance: number; price: number }

// component
const BuyButtonsComponent: FC<Readonly<IProps>> = (props) => {
  const { target, walletBalance, price } = props;
  const t = useT();
  const walletEnough = walletBalance >= price;
  const router = useRouter();
  const [message, setMessage] = useState<ActionMessage>();
  const [pending, startTransition] = useTransition();

  function buy(method: "wallet" | "card") {
    setMessage(undefined);

    startTransition(async () => {
      const result =
        target.kind === "package"
          ? await buyPackageAction({ packageId: target.packageId, method })
          : await buySupportAction({ method });

      if (!result.ok) return setMessage({ ok: false, text: result.error });
      if (result.redirect) return router.push(result.redirect);
      setMessage({ ok: true, text: result.message ?? t("Done") });
      router.refresh();
    });
  }

  // return
  return (
    <div className="space-y-2">
      {walletEnough ? (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary" disabled={pending} onClick={() => buy("wallet")}>
            <Wallet className="size-4" /> {t("From wallet")}</button>
          <button className="btn-outline" disabled={pending} onClick={() => buy("card")}>
            <CreditCard className="size-4" /> {t("By card")}</button>
        </div>
      ) : (
        <>
          <button className="btn-primary w-full" disabled={pending} onClick={() => buy("card")}>
            <CreditCard className="size-4" /> {t("Pay by card")}</button>
          <p className="text-center text-xs text-muted">
            {t("Not enough in the wallet")}{" "}{price - walletBalance} ₴.{" "}
            <Link href="/dashboard/wallet" className="font-medium text-brand">
              {t("Top up")}</Link>
          </p>
        </>
      )}
      {message && <p className={message.ok ? "text-sm text-brand" : "text-sm text-danger"}>{t(message.text)}</p>}
    </div>
  );
};

export default BuyButtonsComponent;
