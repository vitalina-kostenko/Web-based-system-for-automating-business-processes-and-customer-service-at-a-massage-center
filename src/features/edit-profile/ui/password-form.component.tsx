"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// component
function PasswordFormComponent() {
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
    if (result.error) return setMessage(result.error.message ?? t("Помилка"));
    setMessage(t("Пароль змінено"));
    formElement.reset();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Зміна пароля")}</h2>
        <p className="text-sm text-muted">{t("Після зміни ми вийдемо з інших пристроїв. Мінімум 10 символів.")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Поточний пароль")} placeholder={t("Ваш поточний пароль")} name="current" type="password" required autoComplete="current-password" />
        <Field label={t("Новий пароль")} placeholder={t("Мінімум 10 символів")} name="next" type="password" required minLength={10} autoComplete="new-password" />
      </div>
      {message && <p className="text-sm text-muted">{t(message)}</p>}
      <button className="btn-primary" disabled={pending}>
        {t("Змінити пароль")}</button>
    </form>
  );
}

export default PasswordFormComponent;
