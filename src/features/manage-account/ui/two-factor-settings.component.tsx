"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { authClient } from "@/shared/lib/auth/auth.client";
import { Field } from "@/shared/ui";

// interface
type TwoFactorSettingsProps = { enabled: boolean; required?: boolean };
type Setup = { qr: string; secret: string; backupCodes: string[] };

// component
export function TwoFactorSettings({ enabled, required }: TwoFactorSettingsProps) {
  const router = useRouter();
  const [setup, setSetup] = useState<Setup>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const password = String(new FormData(event.currentTarget).get("password"));
    const result = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (result.error || !result.data || !("totpURI" in result.data)) return setError("Неправильний пароль");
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
    if (result.error) return setError("Код не підійшов. Перевірте час на телефоні й спробуйте ще раз.");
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
    if (result.error) return setError("Неправильний пароль");
    router.refresh();
  }

  // return
  return (
    <section className="card space-y-4">
      <div className="flex items-start gap-3">
        {enabled ? <ShieldCheck className="size-5 text-brand" /> : <ShieldOff className="size-5 text-warn" />}
        <div>
          <h2 className="font-semibold">Двофакторна автентифікація</h2>
          <p className="text-sm text-muted">
            {enabled
              ? "Увімкнено: при вході потрібен код із застосунку на телефоні."
              : required
                ? "Обов'язково для персоналу: ви бачите дані клієнтів. Увімкніть, це 2 хвилини."
                : "Додатковий захист: навіть знаючи пароль, без телефону ніхто не увійде."}
          </p>
        </div>
      </div>

      {enabled && (
        <form onSubmit={disable} className="space-y-3">
          <Field label="Пароль, щоб вимкнути" name="password" type="password" required autoComplete="current-password" />
          <button className="btn-danger border border-danger/40" disabled={pending}>
            Вимкнути 2FA
          </button>
        </form>
      )}

      {!enabled && !setup && (
        <form onSubmit={start} className="space-y-3">
          <Field label="Поточний пароль" name="password" type="password" required autoComplete="current-password" />
          <button className="btn-primary" disabled={pending}>
            Увімкнути 2FA
          </button>
        </form>
      )}

      {setup && (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Відкрийте Google Authenticator, Microsoft Authenticator або 1Password.</li>
            <li>Скануйте QR-код або введіть ключ вручну.</li>
            <li>Введіть 6-значний код нижче.</li>
          </ol>
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR-код для застосунку автентифікації" className="size-48 rounded-xl border border-border bg-white p-2" />
            <div className="space-y-2 text-sm">
              <p className="text-muted">Ключ для ручного введення:</p>
              <code className="block break-all rounded-lg bg-soft p-2 text-xs">{setup.secret}</code>
              <p className="text-muted">Резервні коди (збережіть, кожен спрацьовує один раз):</p>
              <ul className="grid grid-cols-2 gap-1 font-mono text-xs">
                {setup.backupCodes.map((code) => (
                  <li key={code} className="rounded bg-soft px-2 py-1">
                    {code}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <form onSubmit={confirm} className="flex items-end gap-2">
            <Field label="Код із застосунку" name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
            <button className="btn-primary" disabled={pending}>
              Підтвердити
            </button>
          </form>
        </div>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </section>
  );
}
