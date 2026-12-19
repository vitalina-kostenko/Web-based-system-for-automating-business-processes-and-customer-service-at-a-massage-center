// interface
export type MasterRating = { average: number; total: number };

// Зважений середній рейтинг по всіх майстрах (за кількістю відгуків).
export function summarizeRatings(ratings: Iterable<MasterRating>) {
  let sum = 0;
  let total = 0;
  for (const { average, total: count } of ratings) {
    if (!Number.isFinite(average) || count <= 0) continue;
    sum += average * count;
    total += count;
  }
  return { total, average: total ? Math.round((sum / total) * 10) / 10 : null };
}
