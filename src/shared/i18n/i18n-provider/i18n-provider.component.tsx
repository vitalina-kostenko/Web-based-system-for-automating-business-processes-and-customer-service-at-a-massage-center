"use client";

import type { ReactNode, FC } from "react";
import { LocaleContext } from "@/shared/i18n/i18n.context";
import type { Locale } from "@/shared/i18n/locales.constants";

// interface
interface IProps {
  locale: Locale;
  children: ReactNode;
}

// component
const I18nProviderComponent: FC<Readonly<IProps>> = (props) => {
  const { locale, children } = props;

  // return
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
};

export default I18nProviderComponent;
