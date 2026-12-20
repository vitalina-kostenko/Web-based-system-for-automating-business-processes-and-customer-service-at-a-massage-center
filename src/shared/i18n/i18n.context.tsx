"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { defaultLocale, type Locale } from "./locales.constants";
import { makeT, type TFunction } from "./translate.util";

// constant
const LocaleContext = createContext<Locale>(defaultLocale);

// component
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  // return
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

// hook
export function useLocale(): Locale {
  return useContext(LocaleContext);
}

// hook
export function useT(): TFunction {
  const locale = useContext(LocaleContext);
  return useMemo(() => makeT(locale), [locale]);
}
