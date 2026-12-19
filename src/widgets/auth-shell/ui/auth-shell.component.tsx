import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";

// interface
type AuthShellProps = { title: string; subtitle: string; children: ReactNode };

// component
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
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
          <h1 className="page-title">{title}</h1>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
