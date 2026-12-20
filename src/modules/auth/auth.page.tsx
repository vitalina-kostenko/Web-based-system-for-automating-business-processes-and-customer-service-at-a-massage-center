import { findOpenInviteEmail } from "@/entities/master";
import { AuthFormComponent, ForgotPasswordFormComponent, ResetPasswordFormComponent, TwoFactorFormComponent } from "@/features/auth";
import { AuthCardComponent } from "@/shared/components";
import { getT } from "@/shared/i18n/get-t.server";
import { AUTH_COPY, type AuthVariant } from "@/modules/auth/auth.constants";

// interface
interface IProps {
  variant: AuthVariant;
  inviteToken?: string;
  token?: string;
  error?: string;
}

// component
async function AuthPageComponent({ variant, inviteToken, token, error }: IProps) {
  const t = await getT();
  const copy = AUTH_COPY[inviteToken ? "invite" : variant];
  const inviteEmail = inviteToken ? await findOpenInviteEmail(inviteToken) : null;
  // return
  return (
    <>
      <AuthCardComponent title={t(copy.title)} subtitle={t(copy.subtitle)}>
        {(variant === "sign-in" || variant === "sign-up") && (
          <AuthFormComponent mode={variant} inviteToken={inviteToken} inviteEmail={inviteEmail ?? undefined} />
        )}
        {variant === "forgot-password" && <ForgotPasswordFormComponent />}
        {variant === "reset-password" && <ResetPasswordFormComponent token={token} invalid={Boolean(error)} />}
        {variant === "two-factor" && <TwoFactorFormComponent />}
      </AuthCardComponent>
      {(variant === "sign-in" || variant === "sign-up") && (
        <p className="max-w-md text-center text-xs text-muted">
          {t("Перед входом перевірте адресу сайту у вікні браузера. Calma ніколи не просить пароль чи код у листах або месенджерах.")}
        </p>
      )}
    </>
  );
}

export default AuthPageComponent;
