"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";

// component
export function PasswordForm() {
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
    if (result.error) return setMessage(result.error.message ?? "Помилка");
    setMessage("Пароль змінено");
    formElement.reset();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">Зміна пароля</h2>
        <p className="text-sm text-muted">Після зміни ми вийдемо з інших пристроїв. Мінімум 10 символів.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Поточний пароль" placeholder="Ваш поточний пароль" name="current" type="password" required autoComplete="current-password" />
        <Field label="Новий пароль" placeholder="Мінімум 10 символів" name="next" type="password" required minLength={10} autoComplete="new-password" />
      </div>
      {message && <p className="text-sm text-muted">{message}</p>}
      <button className="btn-primary" disabled={pending}>
        Змінити пароль
      </button>
    </form>
  );
}
