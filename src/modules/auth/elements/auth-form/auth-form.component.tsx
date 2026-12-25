"use client";

import { useState, type FormEvent, type FC } from "react";
import { UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/shared/ui";
import { authClient } from "@/shared/services/auth/auth.client";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import type { AccountType } from "@/shared/constants/roles.constants";
import { REFERRAL_BONUS, REFERRAL_MIN_PRICE } from "@/shared/constants/gift.constants";
import { cn } from "@/shared/utils/cn.util";
import { ACCOUNT_OPTIONS } from "@/modules/auth/elements/auth-form/auth-form.constants";
import { useT } from "@/shared/i18n";

// interface
interface IProps { mode: "sign-in" | "sign-up"; inviteToken?: string; inviteEmail?: string; referralCode?: string }

// component
const AuthFormComponent: FC<Readonly<IProps>> = (props) => {
  const { mode, inviteToken, inviteEmail, referralCode } = props;
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";
  const [accountType, setAccountType] = useState<AccountType>("personal");
  const [notice, setNotice] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const result = isSignUp
      ? await authClient.signUp.email({
          email,
          password,
          name: String(form.get("name")),
          acceptTerms: form.get("acceptTerms") === "on",
          ...(inviteToken ? { inviteToken } : { accountType }),
          ...(referralCode ? { referralCode } : {}),
        } as unknown as Parameters<typeof authClient.signUp.email>[0])
      : await authClient.signIn.email({ email, password });

    setPending(false);

    if (result.error) {
      setError(
        result.error.code === "INVALID_ORIGIN"
          ? t("You can sign in only from the main site address. Open Calma from your invitation link or bookmark.")
          : result.error.status === 403
            ? t("Confirm your email: we sent a message with a link. Did not arrive? Try signing in again in a few minutes.")
            : result.error.status === 429
            ? t("Too many attempts. Wait a minute.")
            : result.error.status === 401
              ? t("Wrong email or password")
              : (result.error.message ?? t("Authorisation error")),
      );

      return;
    }

    if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) return;

    if (isSignUp && result.data && "token" in result.data && !result.data.token) {
      setNotice(t("Almost done! We sent an email to confirm your address. Open it to sign in."));

      return;
    }

    router.push(isSignUp && !inviteToken && accountType === "personal" ? "/dashboard/onboarding" : "/dashboard");
    router.refresh();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {isSignUp && inviteToken && (
        <p className="flex items-center gap-2 rounded-xl bg-soft p-3 text-sm">
          <UsersRound className="size-4 shrink-0 text-brand" /> {t("You have been invited to join the centre's team as a master.")}</p>
      )}
      {isSignUp && referralCode && accountType === "personal" && (
        <p className="flex items-center gap-2 rounded-xl bg-soft p-3 text-sm">
          <UsersRound className="size-4 shrink-0 text-brand" /> {t("A friend invited you: after your first visit from {price} ₴ you both get {bonus} ₴.", { price: REFERRAL_MIN_PRICE, bonus: REFERRAL_BONUS })}</p>
      )}
      {isSignUp && !inviteToken && (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-1.5 text-sm font-medium">{t("Account type")}</legend>
          {ACCOUNT_OPTIONS.map(({ value, title, text, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-colors",
                accountType === value ? "border-brand bg-soft" : "border-border hover:bg-soft",
              )}
            >
              <input
                type="radio"
                name="accountType"
                value={value}
                checked={accountType === value}
                onChange={() => setAccountType(value)}
                className="sr-only"
              />
              <Icon className={cn("size-5", accountType === value ? "text-brand" : "text-muted")} />
              <span className="font-medium">{t(title)}</span>
              <span className="text-xs text-muted">{t(text)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {isSignUp && <Field label={t("Name")} placeholder={t("What should we call you")} name="name" required minLength={2} autoComplete="name" />}
      <Field
        label="Email"
        placeholder="name@example.com"
        name="email"
        type="email"
        required
        autoComplete="email"
        defaultValue={inviteEmail}
        readOnly={Boolean(inviteEmail)}
      />
      <Field
        label={t("Password")}
        placeholder={isSignUp ? t("At least 10 characters") : t("Your password")}
        name="password"
        type="password"
        required
        minLength={10}
        autoComplete={isSignUp ? "new-password" : "current-password"}
      />
      {isSignUp && (
        <label className="flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4" />
          <span>
            {t("I agree to the processing of personal data in accordance with the")}{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-brand">
              {t("privacy policy")}</Link>
          </span>
        </label>
      )}
      {!isSignUp && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="text-brand">
            {t("Forgot your password?")}</Link>
        </p>
      )}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      {notice && <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand">{t(notice)}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {!isSignUp ? t("Sign in") : inviteToken ? t("Join the team") : accountType === "business" ? t("Create a business account") : t("Create an account")}
      </button>
      {SITE_CONFIG.isClerkEnabled && !inviteToken && accountType === "personal" && (
        <Link href="/clerk" className="btn-outline w-full">
          {t("Continue with Clerk")}</Link>
      )}
      <p className="text-center text-sm text-muted">
        {isSignUp ? t("Already have an account?") : t("No account yet?")}{" "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="font-medium text-brand">
          {isSignUp ? t("Sign in") : t("Sign up")}
        </Link>
      </p>
    </form>
  );
};

export default AuthFormComponent;
