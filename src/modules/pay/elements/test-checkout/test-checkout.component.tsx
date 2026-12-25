"use client";

import { useState, useTransition, type FC, type FormEvent } from "react";
import { checkTestCard, formatCardNumber, formatExpiry, onlyDigits, TEST_CARDS } from "@/entities/payment/client";
import { confirmTestCardAction, payWithTestCardAction } from "@/features/checkout/api/checkout.actions";
import { BankCodeComponent } from "@/modules/pay/elements/bank-code";
import { CancelPaymentComponent } from "@/modules/pay/elements/cancel-payment";
import { CardFaceComponent } from "@/modules/pay/elements/card-face";
import { PaperReceiptComponent } from "@/modules/pay/elements/paper-receipt";
import { FORM_ID, TEST_CVC, TEST_EXPIRY } from "@/modules/pay/elements/test-checkout/test-checkout.constants";
import { TestWalletComponent } from "@/modules/pay/elements/test-wallet";
import { CARD_TONES, DEFAULT_TONE } from "@/modules/pay/elements/test-wallet/test-wallet.constants";
import { useT } from "@/shared/i18n";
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
  const picked = TEST_CARDS.find((card) => formatCardNumber(card.number) === number);

  const pickCard = (cardNumber: string) => {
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
    <div className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
        <CardFaceComponent tone={picked ? CARD_TONES[picked.outcome] : DEFAULT_TONE} badge={t("Test card")}>
          {step === "code" ? (
            <BankCodeComponent formId={FORM_ID} code={code} onChange={setCode} onSubmit={confirm} />
          ) : (
            <form id={FORM_ID} className="space-y-6" autoComplete="off" noValidate onSubmit={pay}>
              <label className="block space-y-1">
                <span className="text-sm text-white/80">{t("Card number")}</span>

                <input
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0000 0000 0000 0000"
                  value={number}
                  onChange={(event) => setNumber(formatCardNumber(event.target.value))}
                  className="card-input text-xl sm:text-3xl sm:tracking-wider"
                />
              </label>

              <div className="flex gap-6">
                <label className="block w-28 space-y-1">
                  <span className="text-sm text-white/80">{t("Valid until")}</span>

                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                    className="card-input text-lg"
                  />
                </label>

                <label className="block w-20 space-y-1">
                  <span className="text-sm text-white/80">CVC</span>

                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123"
                    value={cvc}
                    onChange={(event) => setCvc(onlyDigits(event.target.value).slice(0, 3))}
                    className="card-input text-lg"
                  />
                </label>
              </div>
            </form>
          )}
        </CardFaceComponent>

        {step === "card" && <TestWalletComponent number={number} disabled={pending} onPick={pickCard} />}
      </div>

      <PaperReceiptComponent heading={t("Your order")} rows={[{ label: t("Purpose"), value: t(title) }]} totalLabel={t("Amount due")} total={formatPrice(amount)}>
        {error && <p role="alert" className="pb-1 text-sm text-danger">{t(error)}</p>}

        <button type="submit" form={FORM_ID} className="btn-primary w-full" disabled={pending || (step === "code" && !code)}>
          {pending ? t("Processing the payment…") : t(step === "code" ? "Confirm" : "Pay")}
        </button>

        <CancelPaymentComponent paymentId={paymentId} />
      </PaperReceiptComponent>
    </div>
  );
};

export default TestCheckoutComponent;
