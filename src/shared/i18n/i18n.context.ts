"use client";

import { createContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/locales.constants";
import type { Dictionary } from "@/shared/i18n/translator.util";

// constant
export const LocaleContext = createContext<{ locale: Locale; dictionary: Dictionary }>({ locale: DEFAULT_LOCALE, dictionary: {} });
