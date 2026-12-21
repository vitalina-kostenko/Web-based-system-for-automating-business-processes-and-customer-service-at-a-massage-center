"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// component
const PasswordFormComponent = () => {
  const t = useT();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setPending(true);
    const form = new FormData(formElement);

    const result = await authClient.changePassword({
      currentPassword: String(form.get("current")),
      newPassword: String(form.get("next")),
      revokeOtherSessions: true,
    });

    setPending(false);
    if (result.error) return setMessage(result.error.message ?? t("Error"));
    setMessage(t("Password changed"));
    formElement.reset();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Change password")}</h2>
        <p className="text-sm text-muted">{t("After the change we will sign you out on other devices. At least 10 characters.")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Current password")} placeholder={t("Your current password")} name="current" type="password" required autoComplete="current-password" />
        <Field label={t("New password")} placeholder={t("At least 10 characters")} name="next" type="password" required minLength={10} autoComplete="new-password" />
      </div>
      {message && <p className="text-sm text-muted">{t(message)}</p>}
      <button className="btn-primary" disabled={pending}>
        {t("Password change")}</button>
    </form>
  );
};

export default PasswordFormComponent;
