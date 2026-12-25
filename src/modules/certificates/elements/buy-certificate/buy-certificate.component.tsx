"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buyCertificateAction } from "@/features/gift-certificate/api/certificate.actions";
import { GiftCardComponent } from "@/shared/components/gift-card";
import { DESIGN_LABELS, GIFT_PRESETS } from "@/modules/certificates/elements/buy-certificate/buy-certificate.constants";
import { GIFT_DESIGNS, GIFT_MAX, GIFT_MESSAGE_MAX, GIFT_MIN, GIFT_RECIPIENT_MAX, type GiftDesign } from "@/shared/constants/gift.constants";
import { Card, Field } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// component
const BuyCertificateComponent = () => {
  const t = useT();
  const router = useRouter();
  const [amount, setAmount] = useState("1000");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [design, setDesign] = useState<GiftDesign>("stones");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const sum = Number(amount);
  const valid = Number.isInteger(sum) && sum >= GIFT_MIN && sum <= GIFT_MAX;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const result = await buyCertificateAction({ amount: sum, recipient, message, design });
      if (!result.ok) return setError(result.error);
      router.push(result.redirect);
    });
  }

  // return
  return (
    <Card as="section" className="grid items-start gap-8 [&>*]:min-w-0 lg:grid-cols-2">
      <form className="space-y-5" onSubmit={submit}>
        <div>
          <h2 className="font-semibold">{t("Give a massage as a gift")}</h2>
          <p className="text-sm text-muted">{t("After payment you get a card with a code to print or send. The certificate has no expiry date.")}</p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {GIFT_PRESETS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={sum === value}
              className={cn("rounded-xl border py-2 text-sm font-medium", sum === value ? "border-brand bg-brand/10" : "border-border hover:bg-soft")}
              onClick={() => setAmount(String(value))}
            >
              {value} ₴
            </button>
          ))}
        </div>
        <Field label={t("Amount, ₴")} placeholder={t("For example, 1000")} type="number" min={GIFT_MIN} max={GIFT_MAX} step={1} required value={amount} onChange={(event) => setAmount(event.target.value)} />
        <Field label={t("Who is it for (optional)")} placeholder={t("For example, Olena")} maxLength={GIFT_RECIPIENT_MAX} value={recipient} onChange={(event) => setRecipient(event.target.value)} />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t("Your wish (optional)")}</span>
          <textarea className="input h-20 resize-none py-2.5" maxLength={GIFT_MESSAGE_MAX} placeholder={t("For example, Rest well, you deserve it")} value={message} onChange={(event) => setMessage(event.target.value)} />
        </label>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">{t("Card design")}</legend>
          <div className="flex flex-wrap gap-2 pt-1.5">
            {GIFT_DESIGNS.map((value) => (
              <button key={value} type="button" aria-pressed={design === value} className={cn("chip-link", design === value && "chip-active")} onClick={() => setDesign(value)}>
                {t(DESIGN_LABELS[value])}
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p className="text-sm text-danger" role="alert">{t(error)}</p>}
        <button type="submit" className="btn-primary w-full" disabled={pending || !valid}>{t("Pay by card")}{valid && ` · ${sum} ₴`}</button>
      </form>
      <div className="space-y-2 lg:sticky lg:top-6">
        <GiftCardComponent design={design} amount={valid ? sum : 0} recipient={recipient} message={message} code="CALMA-····-····-····" />
        <p className="text-center text-xs text-muted">{t("The code appears after payment")}</p>
      </div>
    </Card>
  );
};

export default BuyCertificateComponent;
