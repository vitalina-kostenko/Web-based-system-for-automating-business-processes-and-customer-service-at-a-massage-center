import { enDictionary } from "./dictionaries/en.dictionary";
import { ruDictionary } from "./dictionaries/ru.dictionary";
import type { Locale } from "./locales.constants";

export type TranslateVars = Record<string, string | number>;

export type TFunction = (text: string | null | undefined, vars?: TranslateVars) => string;

// constant
const dictionaries: Record<Locale, Record<string, string>> = { en: enDictionary, uk: {}, ru: ruDictionary };

function normalize(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function translate(locale: Locale, text: string | null | undefined, vars?: TranslateVars) {
  if (!text) return "";
  const found = locale === "uk" ? undefined : dictionaries[locale][text] ?? dictionaries[locale][normalize(text)];
  const result = found ?? text;
  if (!vars) return result;
  return result.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export function makeT(locale: Locale): TFunction {
  return (text, vars) => translate(locale, text, vars);
}
