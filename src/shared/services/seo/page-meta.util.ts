import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, LOCALE_TAGS, type Locale } from "@/shared/i18n/locales.constants";
import { localizePath } from "@/shared/i18n/locale-path.util";
import type { TFunction } from "@/shared/i18n/translator.util";

// interface
interface IPageMeta { path: string; locale: Locale; t: TFunction; title: string; description: string; isHome?: boolean }

// constant
const DESCRIPTION_LIMIT = 160;

// utils
export function shorten(text: string, limit = DESCRIPTION_LIMIT) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);

  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), limit / 2)).replace(/[\s,.;:-]+$/, "")}…`;
}

export function languageLinks(path: string) {
  return { ...Object.fromEntries(LOCALES.map((locale) => [locale, localizePath(path, locale)])), "x-default": localizePath(path, DEFAULT_LOCALE) };
}

export function pageMeta({ path, locale, t, title, description, isHome = false }: IPageMeta): Metadata {
  const url = localizePath(path, locale);
  const summary = shorten(description);
  const image = { url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: t("Calma - online massage booking") };

  return {
    title: isHome ? { absolute: title } : title,
    description: summary,
    alternates: { canonical: url, languages: languageLinks(path) },
    openGraph: {
      type: "website",
      siteName: "Calma",
      url,
      title,
      description: summary,
      locale: LOCALE_TAGS[locale].replace("-", "_"),
      alternateLocale: LOCALES.filter((other) => other !== locale).map((other) => LOCALE_TAGS[other].replace("-", "_")),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description: summary, images: [image] },
  };
}
