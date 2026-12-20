"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/shared/ui";
import { changeEmailAction } from "@/features/manage-account/api/manage-account.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";

// interface
interface IProps { email: string }

// component
function ChangeEmailFormComponent({ email }: IProps) {
  const t = useT();
  const router = useRouter();
  const [message, setMessage] = useState<ActionMessage>();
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
      setMessage({ ok: true, text: t("Адресу змінено") });
      formElement.reset();
      router.refresh();
    });
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Зміна email")}</h2>
        <p className="text-sm text-muted">{t("Зараз:")}{" "}{t(email)}{t(". Для зміни підтвердіть поточний пароль.")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Нова адреса")} placeholder="new@example.com" name="newEmail" type="email" required autoComplete="email" />
        <Field label={t("Поточний пароль")} placeholder={t("Ваш поточний пароль")} name="password" type="password" required autoComplete="current-password" />
      </div>
      {message && <p className={message.ok ? "text-sm text-brand" : "text-sm text-danger"}>{t(message.text)}</p>}
      <button className="btn-primary" disabled={pending}>
        {pending ? t("Зберігаємо…") : t("Змінити email")}
      </button>
    </form>
  );
}

export default ChangeEmailFormComponent;
