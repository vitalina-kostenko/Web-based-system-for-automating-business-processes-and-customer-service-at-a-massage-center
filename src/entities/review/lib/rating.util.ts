// interface
export interface IMasterRating { average: number; total: number }

export function summarizeRatings(ratings: Iterable<IMasterRating>) {
  let sum = 0;
  let total = 0;

  for (const { average, total: count } of ratings) {
    if (!Number.isFinite(average) || count <= 0) continue;
    sum += average * count;
    total += count;
  }

  return { total, average: total ? Math.round((sum / total) * 10) / 10 : null };
}
