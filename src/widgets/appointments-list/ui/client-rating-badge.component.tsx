import { Star, TriangleAlert } from "lucide-react";
import { clientRatingTagLabels, type ClientRatingSummary, type ClientRatingTag } from "@/entities/client-rating";
import { cn } from "@/shared/lib/cn.util";

// Оцінка клієнта від майстрів центру: середня, кількість і найчастіші позначки.
export function ClientRatingBadge({ summary }: { summary?: ClientRatingSummary }) {
  if (!summary) return <p className="text-xs text-muted">Оцінок від майстрів ще немає</p>;
  const tags = Object.entries(summary.tags)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([tag, n]) => `${clientRatingTagLabels[tag as ClientRatingTag]} ×${n}`);
  // return
  return (
    <p
      className={cn("flex flex-wrap items-center gap-1.5 text-xs", summary.attention ? "text-warn" : "text-muted")}
      title={`Пунктуальність ${summary.punctuality} · Ввічливість ${summary.politeness} · Рекомендації ${summary.followsAdvice}`}
    >
      {summary.attention ? <TriangleAlert className="size-3.5" /> : <Star className="size-3.5 fill-warn text-warn" />}
      {summary.average} від майстрів ({summary.count})
      {tags.length > 0 && <span>· {tags.join(", ")}</span>}
    </p>
  );
}
