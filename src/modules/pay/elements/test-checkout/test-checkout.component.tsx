"use client";

import { useState, useTransition, type FC, type FormEvent } from "react";
import { FlaskConical, Lock } from "lucide-react";
import { checkTestCard, formatCardNumber, formatExpiry, onlyDigits, TEST_BANK_CODE, TEST_CARDS } from "@/entities/payment/client";
import { confirmTestCardAction, payWithTestCardAction } from "@/features/checkout/api/checkout.actions";
import { CancelPaymentComponent } from "@/modules/pay/elements/cancel-payment";
import { PaymentSummaryComponent } from "@/modules/pay/elements/payment-summary";
import { TEST_CVC, TEST_EXPIRY } from "@/modules/pay/elements/test-checkout/test-checkout.constants";
import { useT } from "@/shared/i18n";
import { Card, Field } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { paymentId: string; title: string; amount: number }

// component
const TestCheckoutComponent: FC<Readonly<IProps>> = (props) => {
  const { paymentId, title, amount } = props;
  const t = useT();
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"card" | "code">("card");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const fillCard = (cardNumber: string) => {
    setNumber(formatCardNumber(cardNumber));
    setExpiry(TEST_EXPIRY);
    setCvc(TEST_CVC);
    setError("");
  };

  const pay = (event: FormEvent) => {
    event.preventDefault();
    const check = checkTestCard({ number, expiry, cvc });
    if (!check.ok) return setError(check.error);

    startTransition(async () => {
      setError("");
      const result = await payWithTestCardAction({ paymentId, number, expiry, cvc });
      if (!result.ok) return setError(result.error);
      if (result.step === "challenge") setStep("code");
    });
  };

  const confirm = (event: FormEvent) => {
    event.preventDefault();

    startTransition(async () => {
      setError("");
      const result = await confirmTestCardAction({ paymentId, code });
      if (!result.ok) setError(result.error);
    });
  };

  // return
  return (
    <div className="mx-auto grid max-w-3xl items-start gap-5 md:grid-cols-[1fr_260px]">
      <Card as="section" className="space-y-5">
        <PaymentSummaryComponent title={title} amount={amount} />

        {step === "card" ? (
          <form className="space-y-4" autoComplete="off" noValidate onSubmit={pay}>
            <Field
              label="Card number"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0000 0000 0000 0000"
              className="text-base tracking-wider tabular-nums"
              value={number}
              onChange={(event) => setNumber(formatCardNumber(event.target.value))}
            />

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Valid until"
                inputMode="numeric"
                autoComplete="off"
                placeholder="MM/YY"
                value={expiry}
                onChange={(event) => setExpiry(formatExpiry(event.target.value))}
              />

              <Field
                label="CVC"
                inputMode="numeric"
                autoComplete="off"
                placeholder="123"
                value={cvc}
                onChange={(event) => setCvc(onlyDigits(event.target.value).slice(0, 3))}
              />
            </div>

            {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}

            <button type="submit" className="btn-primary w-full" disabled={pending}>
              <Lock className="size-4" /> {pending ? t("Processing the payment…") : t("Pay {amount}", { amount: formatPrice(amount) })}
            </button>
          </form>
        ) : (
          <form className="space-y-4" autoComplete="off" noValidate onSubmit={confirm}>
            <p className="text-sm text-muted">{t("The bank asks to confirm the payment. Test code: {code}", { code: TEST_BANK_CODE })}</p>

            <Field
              label="Bank code"
              inputMode="numeric"
              autoComplete="off"
              placeholder={TEST_BANK_CODE}
              value={code}
              onChange={(event) => setCode(onlyDigits(event.target.value).slice(0, 6))}
            />

            {error && <p role="alert" className="text-sm text-danger">{t(error)}</p>}

            <button type="submit" className="btn-primary w-full" disabled={pending || !code}>
              {t("Confirm")}
            </button>
          </form>
        )}

        <CancelPaymentComponent paymentId={paymentId} />
      </Card>

      <aside className="space-y-3">
        <p className="flex items-start gap-2 text-sm text-warn">
          <FlaskConical className="mt-0.5 size-4 shrink-0" /> {t("Test mode: no real money is charged. Do not enter a real card.")}
        </p>

        <p className="text-sm font-medium">{t("Test cards")}</p>

        <ul className="space-y-2">
          {TEST_CARDS.map((card) => {
            const formatted = formatCardNumber(card.number);

            return (
              <li key={card.number}>
                <button
                  type="button"
                  disabled={pending || step === "code"}
                  onClick={() => fillCard(card.number)}
                  className={cn(
                    "w-full rounded-2xl border px-3 py-2 text-left transition-colors disabled:opacity-50",
                    number === formatted ? "border-brand bg-brand/10" : "border-border bg-surface hover:bg-soft",
                  )}
                >
                  <span className="block text-sm tabular-nums">{formatted}</span>
                  <span className="block text-xs text-muted">{t(card.label)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
};

export default TestCheckoutComponent;
