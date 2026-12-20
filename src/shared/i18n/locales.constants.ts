export const locales = ["en", "uk", "ru"] as const;

export type Locale = (typeof locales)[number];

// constant
export const defaultLocale: Locale = "en";

export const localeCookie = "calma-locale";

export const localeTags: Record<Locale, string> = { en: "en-US", uk: "uk-UA", ru: "ru-RU" };

export const localeNames: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  uk: { short: "UA", full: "Українська" },
  ru: { short: "RU", full: "Русский" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}
