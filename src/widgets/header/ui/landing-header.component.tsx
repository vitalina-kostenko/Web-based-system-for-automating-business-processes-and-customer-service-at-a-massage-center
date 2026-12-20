import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { Logo } from "@/shared/ui";
import { ThemeToggleComponent } from "@/features/toggle-theme";
import { getT } from "@/shared/i18n/get-t.server";
import { LanguageSwitcherComponent } from "@/shared/i18n";

const NAV_LINKS = [
  { href: "/#services", label: "Послуги" },
  { href: "/#masters", label: "Майстри" },
  { href: "/#partners", label: "Партнери" },
  { href: "/#loyalty", label: "Лояльність" },
  { href: "/#faq", label: "Питання" },
];

// component
async function LandingHeaderComponent() {
  const t = await getT();
  const user = await getSessionUser();
  // return
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-bg/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href={user ? "/dashboard" : "/"}
          aria-label={user ? t("До дашборду") : t("На головну")}
        >
          <Logo />
        </Link>
        <nav
          aria-label={t("Розділи сторінки")}
          className="hidden items-center gap-1 text-sm text-muted md:flex"
        >
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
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
              <LayoutDashboard className="size-4" /> {t("Дашборд")}</Link>
          ) : (
            <>
              <Link href="/sign-in" className="btn-ghost hidden sm:inline-flex">
                {t("Увійти")}</Link>
              <Link href="/sign-up" className="btn-primary">
                {t("Записатись")}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default LandingHeaderComponent;
