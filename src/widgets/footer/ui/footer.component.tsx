import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "@/shared/ui";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { getT } from "@/shared/i18n/get-t.server";
import FooterColumnTitleComponent, { } from "@/widgets/footer/ui/footer-column-title.component";

// interface
const SECTION_LINKS = [
  { href: "/#services", label: "Послуги" },
  { href: "/#masters", label: "Майстри" },
  { href: "/#partners", label: "Партнери" },
  { href: "/#loyalty", label: "Лояльність" },
];
const INFO_LINKS = [
  { href: "/#faq", label: "Питання та відповіді" },
  { href: "/privacy", label: "Політика конфіденційності" },
];

// component
async function FooterComponent() {
  const t = await getT();
  const { author } = SITE_CONFIG;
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
            <FooterColumnTitleComponent>{t("Центр")}</FooterColumnTitleComponent>
            <ul className="mt-4 space-y-3 text-sm">
              {SECTION_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-fg/85 transition-colors hover:text-brand">{t(label)}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={t("Інформація")}>
            <FooterColumnTitleComponent>{t("Інформація")}</FooterColumnTitleComponent>
            <ul className="mt-4 space-y-3 text-sm">
              {INFO_LINKS.map(({ href, label }) => (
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

export default FooterComponent;
