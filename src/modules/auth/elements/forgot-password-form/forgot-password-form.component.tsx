"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// component
const ForgotPasswordFormComponent = () => {
  const t = useT();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const email = String(new FormData(event.currentTarget).get("email"));
    const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    if (result.error?.status === 429) return setError(t("Too many attempts. Try again in a few minutes."));
    setSent(true);
  }

  if (sent) {
    // return
    return (
      <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand">
        {t("If an account with this email exists, we sent a link to set a new password. It is valid for 30 minutes.")}</p>
    );
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Email" placeholder="name@example.com" name="email" type="email" required autoComplete="email" />
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {t("Send the link")}</button>
    </form>
  );
};

export default ForgotPasswordFormComponent;
