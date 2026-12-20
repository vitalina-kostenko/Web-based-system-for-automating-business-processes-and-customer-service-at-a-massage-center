import { Star, TriangleAlert } from "lucide-react";
import { clientRatingTagLabels, type ClientRatingSummary, type ClientRatingTag } from "../lib/client-rating.util";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

export async function ClientRatingBadge({ summary }: { summary?: ClientRatingSummary }) {
  const t = await getT();
  if (!summary) return <p className="text-xs text-muted">{t("Оцінок від майстрів ще немає")}</p>;
  const tags = Object.entries(summary.tags)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([tag, n]) => `${clientRatingTagLabels[tag as ClientRatingTag]} ×${n}`);
  // return
  return (
    <p
      className={cn("flex flex-wrap items-center gap-1.5 text-xs", summary.attention ? "text-warn" : "text-muted")}
      title={t("Пунктуальність {punctuality} · Ввічливість {politeness} · Рекомендації {followsAdvice}", { punctuality: summary.punctuality, politeness: summary.politeness, followsAdvice: summary.followsAdvice })}
    >
      {summary.attention ? <TriangleAlert className="size-3.5" /> : <Star className="size-3.5 fill-warn text-warn" />}
      {summary.average} {t("від майстрів (")}{summary.count})
      {tags.length > 0 && <span>· {tags.join(", ")}</span>}
    </p>
  );
}
