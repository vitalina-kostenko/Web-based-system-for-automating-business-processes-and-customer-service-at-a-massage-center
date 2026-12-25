import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { Logo } from "@/shared/ui";
import { ThemeToggleComponent } from "@/features/toggle-theme/ui/theme-toggle";
import { getLocalePath, getT } from "@/shared/i18n/get-t.server";
import { LanguageSwitcherComponent } from "@/shared/i18n/language-switcher";
import { NAV_LINKS } from "@/widgets/header/ui/landing-header/landing-header.constants";

// component
const LandingHeaderComponent = async () => {
  const t = await getT();
  const to = await getLocalePath();
  const user = await getSessionUser();

  // return
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-bg/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href={user ? "/dashboard" : to("/")}
          aria-label={`Calma: ${user ? t("To the dashboard") : t("To the home page")}`}
        >
          <Logo />
        </Link>
        <nav
          aria-label={t("Page sections")}
          className="hidden items-center gap-1 text-sm text-muted md:flex"
        >
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={to(href)}
              className="rounded-lg px-3 py-2 transition-colors hover:bg-soft hover:text-fg"
            >
              {t(label)}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcherComponent />
          <ThemeToggleComponent />
          {user ? (
            <Link href="/dashboard" className="btn-primary">
              <LayoutDashboard className="size-4" /> {t("Dashboard")}</Link>
          ) : (
            <>
              <Link href="/sign-in" className="btn-ghost hidden sm:inline-flex">
                {t("Sign in")}</Link>
              <Link href="/sign-up" className="btn-primary">
                {t("Book now")}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default LandingHeaderComponent;
