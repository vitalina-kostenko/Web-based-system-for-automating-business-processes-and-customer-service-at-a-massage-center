import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/shared/ui";
import { siteConfig } from "@/shared/constants/site.constants";
import { getT } from "@/shared/i18n/get-t.server";

// interface
const sectionLinks = [
  { href: "/#services", label: "Послуги" },
  { href: "/#masters", label: "Майстри" },
  { href: "/#partners", label: "Партнери" },
  { href: "/#loyalty", label: "Лояльність" },
];
const infoLinks = [
  { href: "/#faq", label: "Питання та відповіді" },
  { href: "/privacy", label: "Політика конфіденційності" },
];

function ColumnTitle({ children }: { children: string }) {
  // return
  return <h3 className="border-b border-border pb-3 text-xs font-semibold uppercase tracking-wider text-muted">{children}</h3>;
}

// component
export async function LandingFooter() {
  const t = await getT();
  const { author } = siteConfig;
  // return
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {t("Онлайн-запис до масажистів: оберіть процедуру, майстра та вільний час за хвилину, без дзвінків.")}
            </p>
          </div>
          <nav aria-label={t("Розділи сторінки")}>
            <ColumnTitle>{t("Центр")}</ColumnTitle>
            <ul className="mt-4 space-y-3 text-sm">
              {sectionLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-fg/85 transition-colors hover:text-brand">{t(label)}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={t("Інформація")}>
            <ColumnTitle>{t("Інформація")}</ColumnTitle>
            <ul className="mt-4 space-y-3 text-sm">
              {infoLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-fg/85 transition-colors hover:text-brand">{t(label)}</Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${author.email}`} className="inline-flex items-center gap-2 text-fg/85 transition-colors hover:text-brand">
                  <Mail className="size-4" aria-hidden /> {t("Зв'язок з автором")}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mt-10 space-y-2 border-t border-border pt-6 text-xs leading-relaxed text-muted">
          <p className="text-sm font-semibold text-fg/85">Calma</p>
          <p>© {new Date().getFullYear()} {t("Calma. Усі права захищено.")}</p>
          <p>
            {t("Calma є навчальним проєктом, створеним у навчальних цілях, а не діючим масажним центром. Послуги, ціни, майстри та відгуки в ньому демонстраційні.")}
          </p>
          <p>
            {t("Автор роботи: {name}, студентка Черкаського національного університету імені Богдана Хмельницького.", { name: t(author.name) })}{" "}
            {t("Контакт:")}{" "}
            <a href={`mailto:${author.email}`} className="underline underline-offset-2 hover:text-brand">{author.email}</a>
          </p>
          <p>{t("Фото: Pexels (безкоштовна ліцензія)")}</p>
        </div>
      </div>
    </footer>
  );
}
