"use client";

import { useContext, useMemo } from "react";
import { LocaleContext } from "@/shared/i18n/i18n.context";
import type { Locale } from "@/shared/i18n/locales.constants";
import { translateWith, type TFunction } from "@/shared/i18n/translator.util";

// hook
export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

// hook
export function useT(): TFunction {
  const { locale, dictionary } = useContext(LocaleContext);

  return useMemo(() => (text, vars) => translateWith(locale, dictionary, text, vars), [locale, dictionary]);
}
