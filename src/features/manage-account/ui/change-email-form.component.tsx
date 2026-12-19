"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/shared/ui";
import { changeEmailAction } from "../api/manage-account.actions";

// component
export function ChangeEmailForm({ email }: { email: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    startTransition(async () => {
      const result = await changeEmailAction({
        newEmail: String(form.get("newEmail")),
        password: String(form.get("password")),
      });
      if (!result.ok) return setMessage({ ok: false, text: result.error });
      setMessage({ ok: true, text: "Адресу змінено" });
      formElement.reset();
      router.refresh();
    });
  }

  // return
  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <div>
        <h2 className="font-semibold">Зміна email</h2>
        <p className="text-sm text-muted">Зараз: {email}. Для зміни підтвердіть поточний пароль.</p>
      </div>
      <Field label="Нова адреса" name="newEmail" type="email" required autoComplete="email" />
      <Field label="Поточний пароль" name="password" type="password" required autoComplete="current-password" />
      {message && <p className={message.ok ? "text-sm text-brand" : "text-sm text-danger"}>{message.text}</p>}
      <button className="btn-primary" disabled={pending}>
        {pending ? "Зберігаємо…" : "Змінити email"}
      </button>
    </form>
  );
}
