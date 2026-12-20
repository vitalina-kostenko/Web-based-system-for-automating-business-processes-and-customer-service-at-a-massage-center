import { cookies } from "next/headers";
import { defaultLocale, isLocale, localeCookie, type Locale } from "./locales.constants";
import { makeT, type TFunction } from "./translate.util";

export async function getLocale(): Promise<Locale> {
  const stored = (await cookies()).get(localeCookie)?.value;
  return isLocale(stored) ? stored : defaultLocale;
}

export async function getT(): Promise<TFunction> {
  return makeT(await getLocale());
}
