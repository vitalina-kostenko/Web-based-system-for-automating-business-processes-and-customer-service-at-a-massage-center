import { ForgotPasswordForm, ResetPasswordForm, TwoFactorForm } from "@/features/auth";
import { AuthShell } from "@/widgets/auth-shell";

// component
export function ForgotPasswordPage() {
  // return
  return (
    <AuthShell title="Відновлення пароля" subtitle="Вкажіть пошту, і ми надішлемо посилання для нового пароля">
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export function ResetPasswordPage({ token, error }: { token?: string; error?: string }) {
  // return
  return (
    <AuthShell title="Новий пароль" subtitle="Щонайменше 10 символів">
      <ResetPasswordForm token={token} invalid={Boolean(error)} />
    </AuthShell>
  );
}

export function TwoFactorPage() {
  // return
  return (
    <AuthShell title="Підтвердження входу" subtitle="Введіть 6-значний код із Google Authenticator або іншого застосунку">
      <TwoFactorForm />
    </AuthShell>
  );
}
