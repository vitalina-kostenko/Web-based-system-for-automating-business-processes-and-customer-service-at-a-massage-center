// interface
export type SearchParams = Record<string, string | string[] | undefined>;
export type Filters = Record<string, string>;

// constant
const MAX_LENGTH = 100;
const MAX_SHOWN = 5000;

export function readFilters(params: SearchParams): Filters {
  const pairs = Object.entries(params).map(([key, value]) => [key, (Array.isArray(value) ? value[0] : value)?.trim().slice(0, MAX_LENGTH) ?? ""] as const);

  return Object.fromEntries(pairs.filter(([, value]) => value));
}

const simplify = (text: string) => text.toLocaleLowerCase("uk").replace(/[\u2019\u02bc`]/g, "'").replace(/\s+/g, " ").trim();

export function matchesText(query: string | undefined, ...texts: (string | null | undefined)[]) {
  if (!query) return true;
  const source = simplify(texts.filter(Boolean).join(" "));

  return simplify(query).split(" ").every((word) => source.includes(word));
}

export function inDates(day: string, from: string | undefined, to: string | undefined) {
  return (!from || day >= from) && (!to || day <= to);
}

export function hrefWith(path: string, filters: Filters, patch: Record<string, string | undefined>) {
  const params = new URLSearchParams(Object.entries({ ...filters, ...patch }).filter((pair): pair is [string, string] => Boolean(pair[1])));
  const query = params.toString();

  return query ? `${path}?${query}` : path;
}

export function shownCount(filters: Filters, step: number) {
  const value = Number(filters.show);

  return Number.isInteger(value) && value > step ? Math.min(value, MAX_SHOWN) : step;
}
