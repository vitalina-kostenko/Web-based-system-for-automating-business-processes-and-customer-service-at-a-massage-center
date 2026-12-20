import { enDictionary } from "./dictionaries/en.dictionary";
import { ruDictionary } from "./dictionaries/ru.dictionary";
import type { Locale } from "./locales.constants";

export type TranslateVars = Record<string, string | number>;

export type TFunction = (text: string | null | undefined, vars?: TranslateVars) => string;

interface Pattern {
  regex: RegExp;
  literalLength: number;
  names: string[];
  target: string;
}

// constant
const dictionaries: Record<Locale, Record<string, string>> = { en: enDictionary, uk: {}, ru: ruDictionary };

const placeholder = /\{(\w+)\}/g;

const patternCache = new Map<Locale, Pattern[]>();

function normalize(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function patternsFor(locale: Locale) {
  const cached = patternCache.get(locale);
  if (cached) return cached;
  const list: Pattern[] = [];
  for (const [source, target] of Object.entries(dictionaries[locale])) {
    if (!placeholder.test(source)) continue;
    placeholder.lastIndex = 0;
    const names: string[] = [];
    const body = escapeRegex(source).replace(/\\\{(\w+)\\\}/g, (_match, name: string) => {
      names.push(name);
      return "(.+?)";
    });
    list.push({ regex: new RegExp(`^${body}$`), names, target, literalLength: source.replace(/\{\w+\}/g, "").length });
  }
  list.sort((a, b) => b.literalLength - a.literalLength);
  patternCache.set(locale, list);
  return list;
}

function fill(text: string, vars?: TranslateVars) {
  if (!vars) return text;
  return text.replace(placeholder, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export function translate(locale: Locale, text: string | null | undefined, vars?: TranslateVars) {
  if (!text) return "";
  if (locale === "uk") return fill(text, vars);
  const dictionary = dictionaries[locale];
  const exact = dictionary[text] ?? dictionary[normalize(text)];
  if (exact !== undefined) return fill(exact, vars);
  for (const pattern of patternsFor(locale)) {
    const match = pattern.regex.exec(text);
    if (!match) continue;
    const captured: TranslateVars = {};
    pattern.names.forEach((name, index) => {
      const value = match[index + 1] ?? "";
      captured[name] = dictionary[value] ?? value;
    });
    return fill(pattern.target, { ...captured, ...vars });
  }
  return fill(text, vars);
}

export function makeT(locale: Locale): TFunction {
  return (text, vars) => translate(locale, text, vars);
}
