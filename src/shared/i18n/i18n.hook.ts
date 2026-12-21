"use client";

import { useContext, useMemo } from "react";
import { LocaleContext } from "@/shared/i18n/i18n.context";
import type { Locale } from "@/shared/i18n/locales.constants";
import { makeT, type TFunction } from "@/shared/i18n/translate.util";

// hook
export function useLocale(): Locale {
  return useContext(LocaleContext);
}

// hook
export function useT(): TFunction {
  const locale = useContext(LocaleContext);

  return useMemo(() => makeT(locale), [locale]);
}
