import { Suspense } from "react";
import { PaymentResult } from "@/features/checkout";
import type { ReactNode } from "react";
import Link from "next/link";
import { roleLabels } from "@/shared/constants/roles.constants";
import type { SessionUser } from "@/shared/services/auth/session.service";
import { initials } from "@/shared/utils/format.util";
import { Logo } from "@/shared/ui";
import { SignOutButton } from "@/features/auth";
import { ThemeToggle } from "@/features/toggle-theme";
import { LiveSync } from "@/features/live-sync";
import { NotificationBell } from "@/widgets/notification-bell";
import { SidebarNav } from "./sidebar-nav.component";
import { PageBand } from "./page-band.component";
import { getT } from "@/shared/i18n/get-t.server";
import { LanguageSwitcher } from "@/shared/i18n";

// interface
type AppShellProps = {
  user: SessionUser;
  children: ReactNode;
};

// component
export async function AppShell({ user, children }: AppShellProps) {
  const t = await getT();
  // return
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <LiveSync />
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-surface p-4 md:flex">
        <Link href="/dashboard" aria-label={t("До дашборду")} className="px-2 pt-1">
          <Logo />
        </Link>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav role={user.role} variant="side" />
        </div>
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-3 rounded-xl border border-border p-2.5 transition-colors hover:bg-soft"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white dark:text-bg">
            {initials(user.name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted">
              {t(roleLabels[user.role])}
            </span>
          </span>
        </Link>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-bg/80 px-4 backdrop-blur md:justify-end md:px-8">
          <Link
            href="/dashboard"
            aria-label={t("До дашборду")}
            className="md:hidden"
          >
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <NotificationBell userId={user.id} />
            <LanguageSwitcher />
          <ThemeToggle />
            <SignOutButton />
          </div>
        </header>
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-24">
          <div className="mx-auto w-full max-w-6xl">
            <Suspense fallback={null}>
              <PaymentResult />
            </Suspense>
            <PageBand role={user.role} />
            <div className="stagger">{children}</div>
          </div>
        </main>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 p-1.5 backdrop-blur md:hidden">
        <SidebarNav role={user.role} variant="bottom" />
      </div>
    </div>
  );
}
