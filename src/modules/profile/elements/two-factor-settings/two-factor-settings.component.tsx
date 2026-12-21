"use client";

import { useState, type FormEvent, type FC } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { authClient } from "@/shared/services/auth/auth.client";
import { Field } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { enabled: boolean; required?: boolean }
interface ISetup { qr: string; secret: string; backupCodes: string[] }

// component
const TwoFactorSettingsComponent: FC<Readonly<IProps>> = (props) => {
  const { enabled, required } = props;
  const t = useT();
  const router = useRouter();
  const [setup, setSetup] = useState<ISetup>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const password = String(new FormData(event.currentTarget).get("password"));
    const result = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (result.error || !result.data || !("totpURI" in result.data)) return setError(t("Wrong password"));
    const secret = new URL(result.data.totpURI).searchParams.get("secret") ?? "";
    setSetup({ qr: await QRCode.toDataURL(result.data.totpURI, { margin: 1, width: 192 }), secret, backupCodes: result.data.backupCodes });
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    const result = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (result.error) return setError(t("The code did not work. Check the time on your phone and try again."));
    setSetup(undefined);
    router.refresh();
  }

  async function disable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const password = String(new FormData(event.currentTarget).get("password"));
    const result = await authClient.twoFactor.disable({ password });
    setPending(false);
    if (result.error) return setError(t("Wrong password"));
    router.refresh();
  }

  // return
  return (
    <section className="space-y-4">
      <div className="flex items-start gap-3">
        {enabled ? <ShieldCheck className="size-5 text-brand" /> : <ShieldOff className="size-5 text-warn" />}
        <div>
          <h2 className="font-semibold">{t("Two-factor authentication")}</h2>
          <p className="text-sm text-muted">
            {enabled
              ? t("Enabled: a code from the app on your phone is required at sign-in.")
              : required
                ? t("Required for staff: you can see client data. Enable it, it takes 2 minutes.")
                : t("Extra protection: even with your password, nobody can sign in without your phone.")}
          </p>
        </div>
      </div>

      {enabled && (
        <form onSubmit={disable} className="space-y-3">
          <Field label={t("Password to disable")} placeholder={t("Your current password")} name="password" type="password" required autoComplete="current-password" />
          <button className="btn-danger border border-danger/40" disabled={pending}>
            {t("Disable 2FA")}</button>
        </form>
      )}

      {!enabled && !setup && (
        <form onSubmit={start} className="space-y-3">
          <Field label={t("Current password")} placeholder={t("Your current password")} name="password" type="password" required autoComplete="current-password" />
          <button className="btn-primary" disabled={pending}>
            {t("Enable 2FA")}</button>
        </form>
      )}

      {setup && (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>{t("Open Google Authenticator, Microsoft Authenticator or 1Password.")}</li>
            <li>{t("Scan the QR code or enter the key manually.")}</li>
            <li>{t("Enter the 6-digit code below.")}</li>
          </ol>
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start">
            <img src={setup.qr} alt={t("QR code for the authenticator app")} className="size-48 rounded-xl border border-border bg-white p-2" />
            <div className="space-y-2 text-sm">
              <p className="text-muted">{t("Key for manual entry:")}</p>
              <code className="block break-all rounded-lg bg-soft p-2 text-xs">{t(setup.secret)}</code>
              <p className="text-muted">{t("Backup codes (save them, each works once):")}</p>
              <ul className="grid grid-cols-2 gap-1 font-mono text-xs">
                {setup.backupCodes.map((code) => (
                  <li key={code} className="rounded bg-soft px-2 py-1">
                    {t(code)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <form onSubmit={confirm} className="flex items-end gap-2">
            <Field label={t("Code from the app")} name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
            <button className="btn-primary" disabled={pending}>
              {t("Confirm")}</button>
          </form>
        </div>
      )}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
    </section>
  );
};

export default TwoFactorSettingsComponent;
