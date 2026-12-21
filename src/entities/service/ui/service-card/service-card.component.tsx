"use client";

import type { FC } from "react";
import { Clock, Star } from "lucide-react";
import { formatPrice } from "@/shared/utils/format.util";
import { Badge } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  name: string;
  description: string;
  category: string;
  durationMin: number;
  price: number;
  rating?: { average: number; total: number };
  selected?: boolean;
  onSelect?: () => void;
}

// component
const ServiceCardComponent: FC<Readonly<IProps>> = (props) => {
  const { name, description, category, durationMin, price, rating, selected, onSelect } = props;
  const t = useT();

  const body = (
    <>
      <span className="flex items-center justify-between">
        <Badge>{t(category)}</Badge>
        {rating && rating.total > 0 && (
          <span className="flex items-center gap-1 text-sm" title={t("{total} reviews", { total: rating.total })}>
            <Star className="size-4 fill-warn text-warn" /> {rating.average.toFixed(1)}
            <span className="text-xs text-muted">({rating.total})</span>
          </span>
        )}
      </span>
      <h3 className="text-lg font-semibold">{t(name)}</h3>
      <p className="flex-1 text-sm text-muted">{t(description)}</p>
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 text-muted">
          <Clock className="size-4" /> {durationMin} {t("min")}</span>
        <span className="font-semibold">{formatPrice(price)}</span>
      </div>
      {onSelect && <span className="text-sm font-medium text-brand">{selected ? t("Open →") : t("Details and contraindications →")}</span>}
    </>
  );

  const cls = cn("card flex flex-col gap-3 text-left transition hover:-translate-y-0.5 hover:shadow-md", selected && "border-brand ring-2 ring-brand/30");

  // return
  if (!onSelect) return <article className={cls}>{body}</article>;

  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cn(cls, "w-full")}>
      {body}
    </button>
  );
};

export default ServiceCardComponent;
