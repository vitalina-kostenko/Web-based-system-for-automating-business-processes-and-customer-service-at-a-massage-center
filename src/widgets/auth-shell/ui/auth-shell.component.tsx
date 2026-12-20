import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { LanguageSwitcher } from "@/shared/i18n";

// interface
type AuthShellProps = { title: string; subtitle: string; children: ReactNode };

// component
export async function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const t = await getT();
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
          <h1 className="page-title">{t(title)}</h1>
          <p className="text-sm text-muted">{t(subtitle)}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
