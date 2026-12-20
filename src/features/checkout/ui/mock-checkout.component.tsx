"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FlaskConical } from "lucide-react";
import { mockPayAction } from "@/features/checkout/api/checkout.actions";
import { useT } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps { paymentId: string; amountLabel: string; title: string }

// component
function MockCheckoutComponent({ paymentId, amountLabel, title }: IProps) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function finish(outcome: "paid" | "failed" | "cancelled") {
    startTransition(async () => {
      const result = await mockPayAction({ paymentId, outcome });
      if (!result.ok) return setError(result.error);
      const base = `for=${result.purpose}&sum=${result.amount}`;
      const target = outcome === "paid" ? `${result.next}?paid=1&${base}` : `${result.next}?payment=${outcome}&${base}`;
      router.push(target);
      router.refresh();
    });
  }

  // return
  return (
    <Card as="section" className="mx-auto max-w-md space-y-5">
      <p className="flex items-center gap-2 rounded-xl bg-warn/15 p-3 text-sm text-warn">
        <FlaskConical className="size-4 shrink-0" /> {t("Тестовий режим: гроші не списуються, дані картки не вводяться.")}</p>
      <div className="space-y-1 text-center">
        <CreditCard className="mx-auto size-8 text-brand" />
        <p className="text-sm text-muted">{t(title)}</p>
        <p className="text-3xl font-semibold">{t(amountLabel)}</p>
      </div>
      <div className="grid gap-2">
        <button className="btn-primary" disabled={pending} onClick={() => finish("paid")}>
          {t("Оплата пройшла")}</button>
        <button className="btn-outline" disabled={pending} onClick={() => finish("failed")}>
          {t("Банк відхилив платіж")}</button>
        <button className="btn-ghost" disabled={pending} onClick={() => finish("cancelled")}>
          {t("Скасувати")}</button>
      </div>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </Card>
  );
}

export default MockCheckoutComponent;
