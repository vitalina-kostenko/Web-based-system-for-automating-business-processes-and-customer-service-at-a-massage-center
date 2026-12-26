import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/shared/i18n/locales.constants";
import { makeT } from "@/shared/i18n/translate.util";
import type { TFunction } from "@/shared/i18n/translator.util";
import { LOCALE_HEADER, localizePath } from "@/shared/i18n/locale-path.util";

async function getPathLocale() {
  const fromPath = (await headers()).get(LOCALE_HEADER);

  return isLocale(fromPath) ? fromPath : null;
}

export async function getLocale(): Promise<Locale> {
  const fromPath = await getPathLocale();
  if (fromPath) return fromPath;
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;

  return isLocale(stored) ? stored : DEFAULT_LOCALE;
}

export async function getT(): Promise<TFunction> {
  return makeT(await getLocale());
}

export async function getLocalePath() {
  const locale = await getPathLocale();

  return (path: string) => (locale ? localizePath(path, locale) : path);
}
