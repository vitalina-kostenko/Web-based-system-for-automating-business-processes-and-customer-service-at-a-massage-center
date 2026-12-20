import Link from "next/link";
import { SignOutButton } from "@/features/auth";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";
import { LanguageSwitcher } from "@/shared/i18n";
import { getT } from "@/shared/i18n/get-t.server";
import { NotificationBell } from "./notification-bell.component";

// interface
type DashboardHeaderProps = { userId: string };

// component
export async function DashboardHeader({ userId }: DashboardHeaderProps) {
  const t = await getT();
  // return
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-bg/80 px-4 backdrop-blur md:justify-end md:px-8">
      <Link href="/dashboard" aria-label={t("До дашборду")} className="md:hidden">
        <Logo />
      </Link>
      <div className="flex items-center gap-1">
        <NotificationBell userId={userId} />
        <LanguageSwitcher />
        <ThemeToggle />
        <SignOutButton />
      </div>
    </header>
  );
}
