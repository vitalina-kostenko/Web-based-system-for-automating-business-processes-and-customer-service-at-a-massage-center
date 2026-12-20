"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { formatPrice } from "@/shared/utils/format.util";
import { useT } from "@/shared/i18n";

const PAID_TEXT: Record<string, string> = {
  topup: "Гаманець поповнено. Гроші вже на балансі.",
  package: "Пакет придбано. Сеанси з нього з’являться під час запису як спосіб оплати «Сеанс із пакета».",
  appointment: "Запис оплачено. Статус можна переглянути в розділі «Мої записи».",
  order: "Замовлення оплачено. Заберіть його в обраному центрі під час візиту.",
  support: "Оплату підтримки зараховано.",
};

// component
function PaymentResultComponent() {
  const t = useT();
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [closedKey, setClosedKey] = useState("");
  const key = params.toString();
  const paid = params.get("paid") === "1";
  const failed = params.get("payment");
  const purpose = params.get("for") ?? "";
  const sum = Number(params.get("sum"));

  if (closedKey === key || (!paid && !failed)) return null;
  const amount = Number.isFinite(sum) && sum > 0 ? t(" на суму {v1}", { v1: formatPrice(sum) }) : "";
  // return
  return (
    <div
      role="status"
      className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 text-sm ${paid ? "border-brand/40 bg-brand/10 text-brand" : "border-danger/40 bg-danger/10 text-danger"}`}
    >
      {paid ? <CircleCheck className="mt-0.5 size-5 shrink-0" /> : <CircleAlert className="mt-0.5 size-5 shrink-0" />}
      <div className="flex-1">
        <p className="text-base font-semibold">
          {paid ? t("Оплата пройшла успішно{amount}", { amount }) : failed === "failed" ? t("Банк відхилив платіж") : t("Оплату скасовано")}
        </p>
        <p>{paid ? (PAID_TEXT[purpose] ?? t("Платіж зараховано.")) : t("Гроші не списано. Можна спробувати ще раз.")}</p>
      </div>
      <button
        aria-label={t("Закрити")}
        className="rounded-full p-1 hover:bg-black/5"
        onClick={() => {
          setClosedKey(key);
          router.replace(pathname);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export default PaymentResultComponent;
