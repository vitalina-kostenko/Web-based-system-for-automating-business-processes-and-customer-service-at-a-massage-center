import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/shared/i18n/locales.constants";
import { makeT, type TFunction } from "@/shared/i18n/translate.util";

export async function getLocale(): Promise<Locale> {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;

  return isLocale(stored) ? stored : DEFAULT_LOCALE;
}

export async function getT(): Promise<TFunction> {
  return makeT(await getLocale());
}
