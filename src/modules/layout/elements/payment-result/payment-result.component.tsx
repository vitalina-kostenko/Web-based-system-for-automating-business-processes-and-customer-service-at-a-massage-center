"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { formatPrice } from "@/shared/utils/format.util";
import { PAID_TEXT } from "@/modules/layout/elements/payment-result/payment-result.constants";
import { useT } from "@/shared/i18n";

// component
const PaymentResultComponent = () => {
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
  const amount = Number.isFinite(sum) && sum > 0 ? t("for {v1}", { v1: formatPrice(sum) }) : "";

  // return
  return (
    <div
      role="status"
      className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 text-sm ${paid ? "border-brand/40 bg-brand/10 text-brand" : "border-danger/40 bg-danger/10 text-danger"}`}
    >
      {paid ? <CircleCheck className="mt-0.5 size-5 shrink-0" /> : <CircleAlert className="mt-0.5 size-5 shrink-0" />}
      <div className="flex-1">
        <p className="text-base font-semibold">
          {paid ? t("Payment succeeded{amount}", { amount }) : failed === "failed" ? t("The bank declined the payment") : t("Payment cancelled")}
        </p>
        <p>{paid ? (PAID_TEXT[purpose] ?? t("Payment received.")) : t("No money was charged. You can try again.")}</p>
      </div>
      <button
        aria-label={t("Close")}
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
};

export default PaymentResultComponent;
