import { findOpenInviteEmail } from "@/entities/master";
import { AuthForm, ForgotPasswordForm, ResetPasswordForm, TwoFactorForm } from "@/features/auth";
import { AuthCard } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import { AUTH_COPY, type AuthVariant } from "./auth.constants";

// interface
type AuthPageProps = {
  variant: AuthVariant;
  inviteToken?: string;
  token?: string;
  error?: string;
};

// component
export async function AuthPage({ variant, inviteToken, token, error }: AuthPageProps) {
  const t = await getT();
  const copy = AUTH_COPY[inviteToken ? "invite" : variant];
  const inviteEmail = inviteToken ? await findOpenInviteEmail(inviteToken) : null;
  // return
  return (
    <>
      <AuthCard title={t(copy.title)} subtitle={t(copy.subtitle)}>
        {(variant === "sign-in" || variant === "sign-up") && (
          <AuthForm mode={variant} inviteToken={inviteToken} inviteEmail={inviteEmail ?? undefined} />
        )}
        {variant === "forgot-password" && <ForgotPasswordForm />}
        {variant === "reset-password" && <ResetPasswordForm token={token} invalid={Boolean(error)} />}
        {variant === "two-factor" && <TwoFactorForm />}
      </AuthCard>
      {(variant === "sign-in" || variant === "sign-up") && (
        <p className="max-w-md text-center text-xs text-muted">
          {t("Перед входом перевірте адресу сайту у вікні браузера. Calma ніколи не просить пароль чи код у листах або месенджерах.")}
        </p>
      )}
    </>
  );
}
