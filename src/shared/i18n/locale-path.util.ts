import { DEFAULT_LOCALE, isLocale, type Locale } from "@/shared/i18n/locales.constants";

// constant
export const LOCALE_HEADER = "x-calma-locale";

const PUBLIC_PATH = /^\/(masters(\/[^/]+)?|partners|privacy)?$/;

// utils
export function isPublicPath(path: string) {
  return PUBLIC_PATH.test(path);
}

export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
  const [, first = "", ...rest] = pathname.split("/");
  if (!isLocale(first)) return { locale: null, path: pathname };

  return { locale: first, path: `/${rest.filter(Boolean).join("/")}` };
}

export function localizePath(path: string, locale: Locale) {
  if (locale === DEFAULT_LOCALE) return path;
  const [, pathname, tail] = /^([^?#]*)(.*)$/.exec(path) ?? [];
  if (!isPublicPath(pathname)) return path;

  return `/${locale}${pathname === "/" ? "" : pathname}${tail}`;
}
