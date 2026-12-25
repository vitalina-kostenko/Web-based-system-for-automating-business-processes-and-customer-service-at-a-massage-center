"use client";

import { useState, useTransition, type FormEvent, type FC } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Field } from "@/shared/ui";
import { deleteAccountAction } from "@/features/manage-account/api/manage-account.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { disabledReason?: string }

// component
const DeleteAccountFormComponent: FC<Readonly<IProps>> = (props) => {
  const { disabledReason } = props;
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
          <TriangleAlert className="size-4" /> {t("Account deletion")}</h2>
        <p className="text-sm text-muted">
          {t("We will delete your profile, quiz answers, notifications and reviews, and cancel upcoming bookings. Past visits stay in the centre's records without your name or email. This cannot be undone.")}</p>
      </div>
      {disabledReason ? (
        <p className="rounded-xl bg-surface p-3 text-sm font-medium">{t(disabledReason)}</p>
      ) : (
        <>
          <Field label={t("Password")} placeholder={t("Your password")} name="password" type="password" required autoComplete="current-password" />
          <Field label={t("To confirm, type DELETE")} placeholder={t("DELETE")} name="confirm" required autoComplete="off" />
          {error && <p className="text-sm text-danger">{t(error)}</p>}
          <button className="btn-danger border border-danger/40" disabled={pending}>
            {pending ? t("Deleting…") : t("Delete account permanently")}
          </button>
        </>
      )}
    </form>
  );
};

export default DeleteAccountFormComponent;
