import type { ReactNode } from "react";
import Link from "next/link";
import { AuthForm } from "@/features/auth";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";

// interface
type AuthPageProps = { mode: "sign-in" | "sign-up"; inviteToken?: string };

/** Спільна рамка сторінок входу: лого, перемикач теми, картка з заголовком. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  // return
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <Link href="/">
        <Logo />
      </Link>
      <div className="card w-full max-w-md space-y-5">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

// page
export function AuthPage({ mode, inviteToken }: AuthPageProps) {
  const isSignUp = mode === "sign-up";
  // return
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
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
