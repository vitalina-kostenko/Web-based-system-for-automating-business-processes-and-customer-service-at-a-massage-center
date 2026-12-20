// interface
export const CLIENT_RATING_TAGS = ["late", "ignores_rules", "conflict", "polite", "follows_advice"] as const;

export type ClientRatingTag = (typeof CLIENT_RATING_TAGS)[number];

export interface IClientRatingSummary {
  count: number;
  average: number;
  punctuality: number;
  politeness: number;
  followsAdvice: number;
  tags: Partial<Record<ClientRatingTag, number>>;
  attention: boolean;
}
