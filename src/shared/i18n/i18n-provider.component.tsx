"use client";

import type { ReactNode } from "react";
import { LocaleContext } from "@/shared/i18n/i18n.context";
import type { Locale } from "@/shared/i18n/locales.constants";

// interface
interface IProps {
  locale: Locale;
  children: ReactNode;
}

// component
function I18nProviderComponent({ locale, children }: IProps) {
  // return
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export default I18nProviderComponent;
