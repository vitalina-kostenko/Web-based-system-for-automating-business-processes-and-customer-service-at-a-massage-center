import Link from "next/link";
import { SignOutButtonComponent } from "@/features/auth";
import { ThemeToggleComponent } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";
import { LanguageSwitcherComponent } from "@/shared/i18n";
import { getT } from "@/shared/i18n/get-t.server";
import NotificationBellComponent, { } from "@/widgets/header/ui/notification-bell.component";

// interface
interface IProps { userId: string }

// component
async function DashboardHeaderComponent({ userId }: IProps) {
  const t = await getT();
  // return
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-bg/80 px-4 backdrop-blur md:justify-end md:px-8">
      <Link href="/dashboard" aria-label={t("До дашборду")} className="md:hidden">
        <Logo />
      </Link>
      <div className="flex items-center gap-1">
        <NotificationBellComponent userId={userId} />
        <LanguageSwitcherComponent />
        <ThemeToggleComponent />
        <SignOutButtonComponent />
      </div>
    </header>
  );
}

export default DashboardHeaderComponent;
