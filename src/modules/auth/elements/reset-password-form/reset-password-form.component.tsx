"use client";

import { useState, type FormEvent, type FC } from "react";
import Link from "next/link";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { token?: string; invalid?: boolean }

// component
const ResetPasswordFormComponent: FC<Readonly<IProps>> = (props) => {
  const { token, invalid } = props;
  const t = useT();
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) return setError(t("Passwords do not match"));
    setPending(true);
    const result = await authClient.resetPassword({ newPassword: password, token: token ?? "" });
    setPending(false);
    if (result.error) return setError(t("The link is invalid or has expired. Request a new one."));
    setDone(true);
  }

  if (invalid || !token) {
    // return
    return (
      <p className="text-sm text-danger">
        {t("The link is invalid or has expired.")}{" "}
        <Link href="/forgot-password" className="font-medium text-brand">
          {t("Request a new one")}</Link>
      </p>
    );
  }

  if (done) {
    // return
    return (
      <p className="text-sm">
        {t("Password changed, all other sessions have been ended.")}{" "}
        <Link href="/sign-in" className="font-medium text-brand">
          {t("Sign in")}</Link>
      </p>
    );
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={t("New password")} placeholder={t("At least 10 characters")} name="password" type="password" required minLength={10} autoComplete="new-password" />
      <Field label={t("Repeat the password")} placeholder={t("Repeat the new password")} name="confirm" type="password" required minLength={10} autoComplete="new-password" />
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {t("Save the password")}</button>
    </form>
  );
};

export default ResetPasswordFormComponent;
