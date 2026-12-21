import type { FC } from "react";
import { Star, TriangleAlert } from "lucide-react";
import { CLIENT_RATING_TAG_LABELS, type IClientRatingSummary, type ClientRatingTag } from "@/entities/client-rating/lib/client-rating.util";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { summary?: IClientRatingSummary }

// component
const ClientRatingBadgeComponent: FC<Readonly<IProps>> = async (props) => {
  const { summary } = props;
  const t = await getT();
  if (!summary) return <p className="text-xs text-muted">{t("No ratings from masters yet")}</p>;

  const tags = Object.entries(summary.tags)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([tag, n]) => `${CLIENT_RATING_TAG_LABELS[tag as ClientRatingTag]} ×${n}`);

  // return
  return (
    <p
      className={cn("flex flex-wrap items-center gap-1.5 text-xs", summary.attention ? "text-warn" : "text-muted")}
      title={t("Punctuality {punctuality} · Politeness {politeness} · Recommendations {followsAdvice}", { punctuality: summary.punctuality, politeness: summary.politeness, followsAdvice: summary.followsAdvice })}
    >
      {summary.attention ? <TriangleAlert className="size-3.5" /> : <Star className="size-3.5 fill-warn text-warn" />}
      {summary.average} {t("from masters (")}{summary.count})
      {tags.length > 0 && <span>· {tags.join(", ")}</span>}
    </p>
  );
};

export default ClientRatingBadgeComponent;
