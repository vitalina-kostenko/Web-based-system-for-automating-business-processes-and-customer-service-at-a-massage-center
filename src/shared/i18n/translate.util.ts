import { EN_DICTIONARY } from "@/shared/i18n/dictionaries/en.dictionary";
import { UK_DICTIONARY } from "@/shared/i18n/dictionaries/uk.dictionary";
import { RU_DICTIONARY } from "@/shared/i18n/dictionaries/ru.dictionary";
import type { Locale } from "@/shared/i18n/locales.constants";
import { translateWith, type Dictionary, type TFunction, type TranslateVars } from "@/shared/i18n/translator.util";

// constant
const DICTIONARIES: Record<Locale, Dictionary> = { en: EN_DICTIONARY, uk: UK_DICTIONARY, ru: RU_DICTIONARY };

export function translate(locale: Locale, text: string | null | undefined, vars?: TranslateVars) {
  return translateWith(locale, DICTIONARIES[locale], text, vars);
}

export function makeT(locale: Locale): TFunction {
  return (text, vars) => translate(locale, text, vars);
}
