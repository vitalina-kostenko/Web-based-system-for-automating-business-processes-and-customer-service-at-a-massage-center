import type { Metadata } from "next";
import { getT } from "@/shared/i18n/get-t.server";
import { LOCALE_HEADER } from "@/shared/i18n/locale-path.util";
import { DEFAULT_LOCALE, isLocale } from "@/shared/i18n/locales.constants";
import type { TFunction } from "@/shared/i18n/translator.util";
import { pageMeta } from "@/shared/services/seo/page-meta.util";
import { headers } from "next/headers";

// interface
interface IPublicPage { path: string; title: string; description: string; isHome?: boolean }

// utils
export async function publicMeta(describe: (t: TFunction) => IPublicPage): Promise<Metadata> {
  const [t, list] = await Promise.all([getT(), headers()]);
  const fromPath = list.get(LOCALE_HEADER);

  return pageMeta({ ...describe(t), t, locale: isLocale(fromPath) ? fromPath : DEFAULT_LOCALE });
}
