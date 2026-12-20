import { CLIENT_RATING_TAGS, type IClientRatingSummary, type ClientRatingTag } from "@/shared/interfaces";

export const clientRatingTags = CLIENT_RATING_TAGS;
export type { IClientRatingSummary, ClientRatingTag };

export const CLIENT_RATING_TAG_LABELS: Record<ClientRatingTag, string> = {
  late: "Запізнився",
  ignores_rules: "Порушував правила центру",
  conflict: "Конфліктна поведінка",
  polite: "Дуже ввічливий",
  follows_advice: "Виконує рекомендації",
};

export const NEGATIVE_TAGS: ClientRatingTag[] = ["late", "ignores_rules", "conflict"];

// interface
interface IRatingRow { punctuality: number; politeness: number; followsAdvice: number; tags: string[] }
const round1 = (n: number) => Math.round(n * 10) / 10;

export function summarizeClientRatings(rows: IRatingRow[]): IClientRatingSummary | null {
  if (!rows.length) return null;
  const mean = (pick: (r: IRatingRow) => number) => rows.reduce((sum, r) => sum + pick(r), 0) / rows.length;
  const punctuality = mean((r) => r.punctuality);
  const politeness = mean((r) => r.politeness);
  const followsAdvice = mean((r) => r.followsAdvice);
  const tags: Partial<Record<ClientRatingTag, number>> = {};
  for (const row of rows) {
    for (const tag of row.tags) {
      if ((clientRatingTags as readonly string[]).includes(tag)) tags[tag as ClientRatingTag] = (tags[tag as ClientRatingTag] ?? 0) + 1;
    }
  }
  const average = (punctuality + politeness + followsAdvice) / 3;
  const negatives = NEGATIVE_TAGS.reduce((sum, tag) => sum + (tags[tag] ?? 0), 0);
  return {
    count: rows.length,
    average: round1(average),
    punctuality: round1(punctuality),
    politeness: round1(politeness),
    followsAdvice: round1(followsAdvice),
    tags,
    attention: average < 3 || negatives >= 2,
  };
}

export function isValidScore(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}
