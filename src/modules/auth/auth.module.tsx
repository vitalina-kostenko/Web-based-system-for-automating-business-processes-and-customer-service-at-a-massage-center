import type { FC } from "react";
import { findOpenInviteEmail } from "@/entities/master";
import { AuthFormComponent } from "@/modules/auth/elements/auth-form";
import { ForgotPasswordFormComponent } from "@/modules/auth/elements/forgot-password-form";
import { ResetPasswordFormComponent } from "@/modules/auth/elements/reset-password-form";
import { TwoFactorFormComponent } from "@/modules/auth/elements/two-factor-form";
import { AuthCardComponent } from "@/modules/auth/elements/auth-card";
import { getT } from "@/shared/i18n/get-t.server";
import { AUTH_COPY, type AuthVariant } from "@/modules/auth/auth.constants";

// interface
interface IProps {
  variant: AuthVariant;
  inviteToken?: string;
  referralCode?: string;
  token?: string;
  error?: string;
}

// module
const AuthModule: FC<Readonly<IProps>> = async (props) => {
  const { variant, inviteToken, referralCode, token, error } = props;
  const t = await getT();
  const copy = AUTH_COPY[inviteToken ? "invite" : variant];
  const inviteEmail = inviteToken ? await findOpenInviteEmail(inviteToken) : null;

  // return
  return (
    <>
      <AuthCardComponent title={t(copy.title)} subtitle={t(copy.subtitle)}>
        {(variant === "sign-in" || variant === "sign-up") && (
          <AuthFormComponent mode={variant} referralCode={inviteToken ? undefined : referralCode} inviteToken={inviteToken} inviteEmail={inviteEmail ?? undefined} />
        )}
        {variant === "forgot-password" && <ForgotPasswordFormComponent />}
        {variant === "reset-password" && <ResetPasswordFormComponent token={token} invalid={Boolean(error)} />}
        {variant === "two-factor" && <TwoFactorFormComponent />}
      </AuthCardComponent>
      {(variant === "sign-in" || variant === "sign-up") && (
        <p className="max-w-md text-center text-xs text-muted">
          {t("Before signing in, check the site address in your browser. Calma never asks for a password or code in emails or messengers.")}
        </p>
      )}
    </>
  );
};

export default AuthModule;
