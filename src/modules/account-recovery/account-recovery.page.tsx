import { ForgotPasswordForm, ResetPasswordForm, TwoFactorForm } from "@/features/auth";
import { AuthShell } from "@/widgets/auth-shell";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function ForgotPasswordPage() {
  const t = await getT();
  // return
  return (
    <AuthShell title={t("Відновлення пароля")} subtitle={t("Вкажіть пошту, і ми надішлемо посилання для нового пароля")}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export async function ResetPasswordPage({ token, error }: { token?: string; error?: string }) {
  const t = await getT();
  // return
  return (
    <AuthShell title={t("Новий пароль")} subtitle={t("Щонайменше 10 символів")}>
      <ResetPasswordForm token={token} invalid={Boolean(error)} />
    </AuthShell>
  );
}

export async function TwoFactorPage() {
  const t = await getT();
  // return
  return (
    <AuthShell title={t("Підтвердження входу")} subtitle={t("Введіть 6-значний код із Google Authenticator або іншого застосунку")}>
      <TwoFactorForm />
    </AuthShell>
  );
}
