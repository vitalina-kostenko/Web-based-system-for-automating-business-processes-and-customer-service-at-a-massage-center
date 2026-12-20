"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Field } from "@/shared/ui";
import { deleteAccountAction } from "@/features/manage-account/api/manage-account.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { disabledReason?: string }

// component
function DeleteAccountFormComponent({ disabledReason }: IProps) {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await deleteAccountAction({
        password: String(form.get("password")),
        confirm: String(form.get("confirm")).trim(),
      });
      if (!result.ok) return setError(result.error);
      router.push("/");
      router.refresh();
    });
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-danger/40 bg-danger/5 p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold text-danger">
          <TriangleAlert className="size-4" /> {t("Видалення акаунта")}</h2>
        <p className="text-sm text-muted">
          {t("Ми видалимо ваш профіль, відповіді опитування, сповіщення й відгуки, скасуємо майбутні записи. Минулі візити залишаться в обліку центру без вашого імені та пошти. Цю дію не можна скасувати.")}</p>
      </div>
      {disabledReason ? (
        <p className="text-sm text-muted">{t(disabledReason)}</p>
      ) : (
        <>
          <Field label={t("Пароль")} placeholder={t("Ваш пароль")} name="password" type="password" required autoComplete="current-password" />
          <Field label={t("Щоб підтвердити, введіть ВИДАЛИТИ")} placeholder={t("ВИДАЛИТИ")} name="confirm" required autoComplete="off" />
          {error && <p className="text-sm text-danger">{t(error)}</p>}
          <button className="btn-danger border border-danger/40" disabled={pending}>
            {pending ? t("Видаляємо…") : t("Видалити акаунт назавжди")}
          </button>
        </>
      )}
    </form>
  );
}

export default DeleteAccountFormComponent;
