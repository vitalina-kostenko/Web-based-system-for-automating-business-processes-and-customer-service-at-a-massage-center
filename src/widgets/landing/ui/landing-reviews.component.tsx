import { BadgeCheck, Clock, Quote, Star } from "lucide-react";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";

// interface
type Review = {
  id: string;
  rating: number;
  comment: string | null;
  masterName: string;
  serviceName: string;
  serviceDescription: string;
  durationMin: number;
  createdAt: Date;
};
type LandingReviewsProps = { reviews: Review[] };

// component
async function ReviewCard({ review }: { review: Review }) {
  const t = await getT();
  const locale = await getLocale();
  // return
  return (
    <figure className="flex h-full min-h-[26rem] w-[min(86vw,22rem)] shrink-0 flex-col gap-4 rounded-3xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div
          className="flex gap-0.5"
          aria-label={t("Оцінка {rating} з 5", { rating: review.rating })}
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
          {t("Процедура:")} <span className="font-medium text-fg">{t(review.serviceName)}</span>
        </p>
        <p className="line-clamp-3 text-muted">{t(review.serviceDescription)}</p>
        <p className="flex items-center gap-3 text-xs text-muted">
          <span className="flex items-center gap-1"><Clock className="size-3.5" /> {review.durationMin} {t("хв")}</span>
          <span className="flex items-center gap-1 text-brand"><BadgeCheck className="size-3.5" /> {t("Підтверджений візит")}</span>
        </p>
      </div>
      <figcaption className="flex items-center gap-3 border-t border-border pt-4 text-sm">
        <span className="flex size-10 items-center justify-center rounded-full bg-soft text-base font-semibold text-brand">
          {t(review.masterName).slice(0, 1)}
        </span>
        <span>
          <span className="block text-sm font-medium">
            {t("Візит до майстра:")}{" "}{t(review.masterName)}
          </span>
          <span className="block text-xs text-muted">
            {review.createdAt.toLocaleDateString(localeTags[locale], {
              month: "long",
              year: "numeric",
            })}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export async function LandingReviews({ reviews }: LandingReviewsProps) {
  const t = await getT();
  const withText = reviews.filter((r) => r.comment);
  if (withText.length === 0) return null;
  // Repeat the list so one half of the track is always wider than the screen, then render it twice for a seamless loop.
  const half = Array.from(
    { length: Math.ceil(8 / withText.length) },
    () => withText,
  ).flat();
  // return
  return (
    <section id="reviews" className="py-12">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="page-title mb-2">{t("Відгуки клієнтів")}</h2>
        <p className="mb-8 text-sm text-muted">
          {t("Відгук можна залишити лише після завершеного візиту. Наведіть курсор, щоб зупинити стрічку.")}</p>
      </div>
      <div className="marquee group overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
        <div className="marquee-track flex w-max gap-5 py-2 group-hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex gap-5"
              aria-hidden={copy === 1 || undefined}
            >
              {half.map((review, index) => (
                <ReviewCard key={`${review.id}-${index}`} review={review} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
