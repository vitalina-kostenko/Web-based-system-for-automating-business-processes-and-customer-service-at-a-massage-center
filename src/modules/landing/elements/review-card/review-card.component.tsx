import type { FC } from "react";
import type { IReviewView } from "@/shared/interfaces";
import { BadgeCheck, Clock, Quote, Star } from "lucide-react";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { review: IReviewView }

// component
const ReviewCardComponent: FC<Readonly<IProps>> = async (props) => {
  const { review } = props;
  const t = await getT();
  const locale = await getLocale();

  // return
  return (
    <figure className="flex h-full min-h-[26rem] w-[min(86vw,22rem)] shrink-0 flex-col gap-4 rounded-3xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div
          className="flex gap-0.5"
          aria-label={t("Rating {rating} out of 5", { rating: review.rating })}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              className={
                i < review.rating
                  ? "size-5 fill-warn text-warn"
                  : "size-5 text-border"
              }
            />
          ))}
        </div>
        <Quote className="size-8 text-brand/25" aria-hidden />
      </div>
      <blockquote className="text-lg leading-relaxed">
        {t(review.comment ?? "")}
      </blockquote>
      <div className="mt-auto space-y-2 rounded-2xl bg-soft p-4 text-sm">
        <p className="text-muted">
          {t("Treatment:")} <span className="font-medium text-fg">{t(review.serviceName)}</span>
        </p>
        <p className="line-clamp-3 text-muted">{t(review.serviceDescription)}</p>
        <p className="flex items-center gap-3 text-xs text-muted">
          <span className="flex items-center gap-1"><Clock className="size-3.5" /> {review.durationMin} {t("min")}</span>
          <span className="flex items-center gap-1 text-brand"><BadgeCheck className="size-3.5" /> {t("Verified visit")}</span>
        </p>
      </div>
      <figcaption className="flex items-center gap-3 border-t border-border pt-4 text-sm">
        <span className="flex size-10 items-center justify-center rounded-full bg-soft text-base font-semibold text-brand">
          {t(review.masterName).slice(0, 1)}
        </span>
        <span>
          <span className="block text-sm font-medium">
            {t("Visit to the master:")}{" "}{t(review.masterName)}
          </span>
          <span className="block text-xs text-muted">
            {review.createdAt.toLocaleDateString(LOCALE_TAGS[locale], {
              month: "long",
              year: "numeric",
            })}
          </span>
        </span>
      </figcaption>
    </figure>
  );
};

export default ReviewCardComponent;
