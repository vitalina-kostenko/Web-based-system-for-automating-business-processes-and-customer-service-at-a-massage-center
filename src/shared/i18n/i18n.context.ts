"use client";

import { createContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/locales.constants";

// constant
export const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);
