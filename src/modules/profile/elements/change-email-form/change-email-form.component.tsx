"use client";

import { useState, useTransition, type FormEvent, type FC } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/shared/ui";
import { changeEmailAction } from "@/features/manage-account/api/manage-account.actions";
import { useT } from "@/shared/i18n";
import type { ActionMessage } from "@/shared/interfaces";

// interface
interface IProps { email: string }

// component
const ChangeEmailFormComponent: FC<Readonly<IProps>> = (props) => {
  const { email } = props;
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
      setMessage({ ok: true, text: t("Address changed") });
      formElement.reset();
      router.refresh();
    });
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Email change")}</h2>
        <p className="text-sm text-muted">{t("Now:")}{" "}{t(email)}{t(". To change it, confirm your current password.")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("New address")} placeholder="new@example.com" name="newEmail" type="email" required autoComplete="email" />
        <Field label={t("Current password")} placeholder={t("Your current password")} name="password" type="password" required autoComplete="current-password" />
      </div>
      {message && <p className={message.ok ? "text-sm text-brand" : "text-sm text-danger"}>{t(message.text)}</p>}
      <button className="btn-primary" disabled={pending}>
        {pending ? t("Saving…") : t("Change email")}
      </button>
    </form>
  );
};

export default ChangeEmailFormComponent;
