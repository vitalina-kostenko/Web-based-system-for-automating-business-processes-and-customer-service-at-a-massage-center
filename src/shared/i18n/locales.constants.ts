export const LOCALES = ["en", "uk", "ru"] as const;

export type Locale = (typeof LOCALES)[number];

// constant
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "calma-locale";

export const LOCALE_TAGS: Record<Locale, string> = { en: "en-US", uk: "uk-UA", ru: "ru-RU" };

export const LOCALE_NAMES: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  uk: { short: "UA", full: "Українська" },
  ru: { short: "RU", full: "Русский" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}
