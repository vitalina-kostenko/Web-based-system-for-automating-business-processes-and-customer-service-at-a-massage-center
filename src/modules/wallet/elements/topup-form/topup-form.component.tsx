"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/shared/utils/cn.util";
import { TOPUP_BONUS_FROM, TOPUP_BONUS_PERCENT, TOPUP_MAX, TOPUP_MIN } from "@/shared/constants/wellness.constants";
import { topUpAction } from "@/features/purchase/api/purchase.actions";
import { useT } from "@/shared/i18n";
import { PRESETS } from "@/modules/wallet/elements/topup-form/topup-form.constants";
import { Card } from "@/shared/ui";

// component
const TopUpFormComponent = () => {
  const t = useT();
  const router = useRouter();
  const [amount, setAmount] = useState(1000);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const bonus = amount >= TOPUP_BONUS_FROM ? Math.round((amount * TOPUP_BONUS_PERCENT) / 100) : 0;

  function submit() {
    setError("");

    startTransition(async () => {
      const result = await topUpAction({ amount });
      if (!result.ok) return setError(result.error);
      if (result.redirect) router.push(result.redirect);
    });
  }

  // return
  return (
    <Card as="section" className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Top up the wallet")}</h2>
        <p className="text-sm text-muted">
          {t("From")}{" "}{TOPUP_BONUS_FROM} {t("₴ we add +")}{TOPUP_BONUS_PERCENT}{t("% as a bonus. You can pay for treatments and packages from the wallet.")}</p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {PRESETS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setAmount(value)}
            className={cn("rounded-xl border py-2 text-sm font-medium", amount === value ? "border-brand bg-brand/10" : "border-border hover:bg-soft")}
          >
            {value} ₴
          </button>
        ))}
      </div>
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{t("Amount, ₴")}</span>
        <input
          type="number"
          min={TOPUP_MIN}
          max={TOPUP_MAX}
          step={50}
          placeholder={t("For example, 1000")}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="input"
        />
      </label>
      {bonus > 0 && <p className="text-sm text-brand">+{bonus} {t("₴ bonus")}</p>}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary w-full" disabled={pending || amount < TOPUP_MIN || amount > TOPUP_MAX} onClick={submit}>
        {t("Top up by")}{" "}{amount} ₴
      </button>
    </Card>
  );
};

export default TopUpFormComponent;
