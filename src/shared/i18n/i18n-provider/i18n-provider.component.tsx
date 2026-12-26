"use client";

import { use, useMemo, type ReactNode, type FC } from "react";
import { LocaleContext } from "@/shared/i18n/i18n.context";
import { loadDictionary } from "@/shared/i18n/load-dictionary.util";
import { isLocale, type Locale } from "@/shared/i18n/locales.constants";

// interface
interface IProps {
  locale: Locale;
  children: ReactNode;
}

// constant
const pageLanguage = typeof document === "undefined" ? null : document.documentElement.lang;
if (isLocale(pageLanguage)) void loadDictionary(pageLanguage);

// component
const I18nProviderComponent: FC<Readonly<IProps>> = (props) => {
  const { locale, children } = props;
  const dictionary = use(loadDictionary(locale));
  const value = useMemo(() => ({ locale, dictionary }), [locale, dictionary]);

  // return
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export default I18nProviderComponent;
