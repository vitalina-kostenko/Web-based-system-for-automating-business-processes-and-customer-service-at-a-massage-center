"use client";

import { useState, type FormEvent, type FC } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  name: string;
  email: string;
  phone: string;
}

// component
const ProfileFormComponent: FC<Readonly<IProps>> = (props) => {
  const { name, email, phone } = props;
  const t = useT();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);

    const result = await authClient.updateUser({
      name: String(form.get("name")),
      phone: String(form.get("phone")),
    });

    setPending(false);
    setMessage(result.error ? (result.error.message ?? t("Error")) : t("Saved"));
    router.refresh();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Personal details")}</h2>
        <p className="text-sm text-muted">{t("This is how masters and support see you.")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Name")} placeholder={t("What should we call you")} name="name" defaultValue={name} required minLength={2} />
        <Field label={t("Phone")} name="phone" defaultValue={phone} type="tel" placeholder="+380" />
      </div>
      <Field label="Email" value={email} readOnly disabled />
      {message && <p className="text-sm text-muted">{t(message)}</p>}
      <button className="btn-primary" disabled={pending}>
        {t("Save")}</button>
    </form>
  );
};

export default ProfileFormComponent;
