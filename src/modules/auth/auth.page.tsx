import Link from "next/link";
import { AuthForm } from "@/features/auth";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";

// interface
type AuthPageProps = { mode: "sign-in" | "sign-up"; inviteToken?: string };

// component
export function AuthPage({ mode, inviteToken }: AuthPageProps) {
  const isSignUp = mode === "sign-up";
  // return
  return (
    <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center gap-6 p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <Link href="/">
        <Logo />
      </Link>
      <div className="card w-full max-w-md space-y-5">
        <div>
          <h1 className="page-title">
            {inviteToken ? "Приєднання до команди" : isSignUp ? "Створення акаунта" : "Вітаємо знову"}
          </h1>
          <p className="text-sm text-muted">
            {inviteToken
              ? "Зареєструйтесь на пошту, на яку прийшло запрошення"
              : isSignUp
                ? "Оберіть тип акаунта та зареєструйтесь"
                : "Увійдіть до особистого кабінету"}
          </p>
        </div>
        <AuthForm mode={mode} inviteToken={inviteToken} />
      </div>
    </div>
  );
}
