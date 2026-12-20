import Link from "next/link";
import { findOpenInviteEmail } from "@/entities/master";
import { AuthForm } from "@/features/auth";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { LanguageSwitcher } from "@/shared/i18n";

// interface
type AuthPageProps = { mode: "sign-in" | "sign-up"; inviteToken?: string };

// component
export async function AuthPage({ mode, inviteToken }: AuthPageProps) {
  const t = await getT();
  const isSignUp = mode === "sign-up";
  const inviteEmail = inviteToken ? await findOpenInviteEmail(inviteToken) : null;
  // return
  return (
    <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center gap-6 p-4">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSwitcher />
          <ThemeToggle />
      </div>
      <Link href="/">
        <Logo />
      </Link>
      <div className="card w-full max-w-md space-y-5">
        <div>
          <h1 className="page-title">
            {inviteToken ? t("Приєднання до команди") : isSignUp ? t("Створення акаунта") : t("Вітаємо знову")}
          </h1>
          <p className="text-sm text-muted">
            {inviteToken
              ? t("Зареєструйтесь на пошту, на яку прийшло запрошення")
              : isSignUp
                ? t("Оберіть тип акаунта та зареєструйтесь")
                : t("Увійдіть до особистого кабінету")}
          </p>
        </div>
        <AuthForm mode={mode} inviteToken={inviteToken} inviteEmail={inviteEmail ?? undefined} />
      </div>
      <p className="max-w-md text-center text-xs text-muted">
        {t("Перед входом перевірте адресу сайту у вікні браузера. Calma ніколи не просить пароль чи код у листах або месенджерах.")}
      </p>
    </div>
  );
}
