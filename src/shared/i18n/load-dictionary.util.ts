import type { Locale } from "@/shared/i18n/locales.constants";
import type { Dictionary } from "@/shared/i18n/translator.util";

// constant
const LOADERS: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("@/shared/i18n/dictionaries/en.dictionary").then((file) => file.EN_DICTIONARY),
  uk: () => import("@/shared/i18n/dictionaries/uk.dictionary").then((file) => file.UK_DICTIONARY),
  ru: () => import("@/shared/i18n/dictionaries/ru.dictionary").then((file) => file.RU_DICTIONARY),
};

const loaded = new Map<Locale, Promise<Dictionary>>();

// utils
export function loadDictionary(locale: Locale) {
  const known = loaded.get(locale);
  if (known) return known;

  const next = LOADERS[locale]().catch((error: unknown) => {
    loaded.delete(locale);
    throw error;
  });

  loaded.set(locale, next);

  return next;
}
