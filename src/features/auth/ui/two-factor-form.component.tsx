"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// component
function TwoFactorFormComponent() {
  const t = useT();
  const router = useRouter();
  const [backup, setBackup] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code")).replace(/\s/g, "");
    const trustDevice = form.get("trust") === "on";
    setPending(true);
    setError("");
    const result = backup
      ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setPending(false);
    if (result.error) {
      return setError(result.error.status === 429 ? t("Забагато спроб. Зачекайте хвилину.") : t("Невірний код. Спробуйте ще раз."));
    }
    router.push("/dashboard");
    router.refresh();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field
        label={backup ? t("Резервний код") : t("Код із застосунку автентифікації")}
        name="code"
        required
        autoComplete="one-time-code"
        inputMode={backup ? "text" : "numeric"}
        placeholder={backup ? "XXXXX-XXXXX" : "123456"}
      />
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="trust" /> {t("Довіряти цьому пристрою 30 днів")}</label>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {t("Підтвердити")}</button>
      <button type="button" className="btn-ghost w-full" onClick={() => setBackup((v) => !v)}>
        {backup ? t("Ввести код із застосунку") : t("Немає доступу до телефону? Резервний код")}
      </button>
    </form>
  );
}

export default TwoFactorFormComponent;
