"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { token?: string; invalid?: boolean }

// component
function ResetPasswordFormComponent({ token, invalid }: IProps) {
  const t = useT();
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) return setError(t("Паролі не збігаються"));
    setPending(true);
    const result = await authClient.resetPassword({ newPassword: password, token: token ?? "" });
    setPending(false);
    if (result.error) return setError(t("Посилання недійсне або застаріло. Запросіть нове."));
    setDone(true);
  }

  if (invalid || !token) {
    // return
    return (
      <p className="text-sm text-danger">
        {t("Посилання недійсне або застаріло.")}{" "}
        <Link href="/forgot-password" className="font-medium text-brand">
          {t("Запросити нове")}</Link>
      </p>
    );
  }
  if (done) {
    // return
    return (
      <p className="text-sm">
        {t("Пароль змінено, усі інші сесії завершено.")}{" "}
        <Link href="/sign-in" className="font-medium text-brand">
          {t("Увійти")}</Link>
      </p>
    );
  }
  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={t("Новий пароль")} placeholder={t("Мінімум 10 символів")} name="password" type="password" required minLength={10} autoComplete="new-password" />
      <Field label={t("Повторіть пароль")} placeholder={t("Повторіть новий пароль")} name="confirm" type="password" required minLength={10} autoComplete="new-password" />
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {t("Зберегти пароль")}</button>
    </form>
  );
}

export default ResetPasswordFormComponent;
