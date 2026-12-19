// Оцінка клієнта майстром: три критерії 1–5 і фіксовані позначки, без вільного тексту
// (щоб не з'являлись образливі чи чутливі коментарі, які бачать інші майстри).

export const clientRatingTags = ["late", "ignores_rules", "conflict", "polite", "follows_advice"] as const;
export type ClientRatingTag = (typeof clientRatingTags)[number];

export const clientRatingTagLabels: Record<ClientRatingTag, string> = {
  late: "Запізнився",
  ignores_rules: "Порушував правила центру",
  conflict: "Конфліктна поведінка",
  polite: "Дуже ввічливий",
  follows_advice: "Виконує рекомендації",
};

export const negativeTags: ClientRatingTag[] = ["late", "ignores_rules", "conflict"];

// interface
type RatingRow = { punctuality: number; politeness: number; followsAdvice: number; tags: string[] };
export type ClientRatingSummary = {
  count: number;
  average: number;
  punctuality: number;
  politeness: number;
  followsAdvice: number;
  tags: Partial<Record<ClientRatingTag, number>>;
  /** Позначка для майстрів: «складний» — середня < 3 або ≥ 2 негативні позначки. */
  attention: boolean;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function summarizeClientRatings(rows: RatingRow[]): ClientRatingSummary | null {
  if (!rows.length) return null;
  const mean = (pick: (r: RatingRow) => number) => rows.reduce((sum, r) => sum + pick(r), 0) / rows.length;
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
  const negatives = negativeTags.reduce((sum, tag) => sum + (tags[tag] ?? 0), 0);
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
