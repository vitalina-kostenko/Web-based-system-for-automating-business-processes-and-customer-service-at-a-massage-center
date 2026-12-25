import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/shared/ui";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { getLocalePath, getT } from "@/shared/i18n/get-t.server";
import FooterColumnTitleComponent, { } from "@/widgets/footer/ui/footer-column-title/footer-column-title.component";
import { SECTION_LINKS, INFO_LINKS } from "@/widgets/footer/ui/footer/footer.constants";

// interface
// component
const FooterComponent = async () => {
  const t = await getT();
  const to = await getLocalePath();
  const { author } = SITE_CONFIG;

  // return
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {t("Online booking for massage therapists: choose a treatment, a master and a free time in a minute, no phone calls.")}
            </p>
          </div>
          <nav aria-label={t("Page sections")}>
            <FooterColumnTitleComponent>{t("Center")}</FooterColumnTitleComponent>
            <ul className="mt-4 space-y-3 text-sm">
              {SECTION_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={to(href)} className="text-fg/85 transition-colors hover:text-brand">{t(label)}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={t("Information")}>
            <FooterColumnTitleComponent>{t("Information")}</FooterColumnTitleComponent>
            <ul className="mt-4 space-y-3 text-sm">
              {INFO_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={to(href)} className="text-fg/85 transition-colors hover:text-brand">{t(label)}</Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${author.email}`} className="inline-flex items-center gap-2 text-fg/85 transition-colors hover:text-brand">
                  <Mail className="size-4" aria-hidden /> {t("Contact the author")}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mt-10 space-y-2 border-t border-border pt-6 text-xs leading-relaxed text-muted">
          <p className="text-sm font-semibold text-fg/85">Calma</p>
          <p>© {new Date().getFullYear()} {t("Calma. All rights reserved.")}</p>
          <p>
            {t("Calma is an educational project created for study purposes, not a real massage center. The services, prices, masters and reviews in it are for demonstration.")}
          </p>
          <p>
            {t("Author: {name}, a student of Bohdan Khmelnytsky National University of Cherkasy.", { name: t(author.name) })}{" "}
            {t("Contact:")}{" "}
            <a href={`mailto:${author.email}`} className="underline underline-offset-2 hover:text-brand">{author.email}</a>
          </p>
          <p>{t("Photos: Pexels (free licence)")}</p>
        </div>
      </div>
    </footer>
  );
};

export default FooterComponent;
