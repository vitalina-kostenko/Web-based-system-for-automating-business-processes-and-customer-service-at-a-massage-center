"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { redeemCertificateAction } from "@/features/gift-certificate/api/certificate.actions";
import { Card } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// component
const RedeemCertificateComponent = () => {
  const t = useT();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [amount, setAmount] = useState(0);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setAmount(0);

    startTransition(async () => {
      const result = await redeemCertificateAction({ code });
      if (!result.ok) return setError(result.error);
      setAmount(result.amount);
      setCode("");
      router.refresh();
    });
  }

  // return
  return (
    <Card as="section" className="flex flex-wrap items-center justify-between gap-4">
      <div className="max-w-md">
        <h2 className="font-semibold">{t("Received a certificate?")}</h2>
        <p className="text-sm text-muted">{t("Enter the code from the card and the money will appear in your wallet.")}</p>
      </div>
      <form className="flex w-full flex-wrap gap-2 sm:w-auto" onSubmit={submit}>
        <input
          className="input min-w-0 flex-1 uppercase tracking-wide sm:w-64"
          placeholder="CALMA-XXXX-XXXX-XXXX"
          aria-label={t("Certificate code")}
          maxLength={40}
          autoComplete="off"
          required
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <button type="submit" className="btn-primary h-11" disabled={pending || !code.trim()}>{t("Activate")}</button>
      </form>
      {error && <p className="w-full text-sm text-danger" role="alert">{t(error)}</p>}
      {amount > 0 && (
        <p className="w-full rounded-xl bg-brand/10 p-3 text-sm text-brand" role="status">
          {t("{amount} ₴ added to your wallet.", { amount })}{" "}
          <Link href="/dashboard/book" className="font-medium underline hover:no-underline">{t("Book a massage")}</Link>
        </p>
      )}
    </Card>
  );
};

export default RedeemCertificateComponent;
