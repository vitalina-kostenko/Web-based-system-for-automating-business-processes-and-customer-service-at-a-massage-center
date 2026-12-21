import type { FC } from "react";
import type { IReviewView } from "@/shared/interfaces";
import { getT } from "@/shared/i18n/get-t.server";
import ReviewCardComponent, { } from "@/modules/landing/elements/review-card/review-card.component";

// interface
interface IProps { reviews: IReviewView[] }

// component
const ReviewsSectionComponent: FC<Readonly<IProps>> = async (props) => {
  const { reviews } = props;
  const t = await getT();
  const withText = reviews.filter((r) => r.comment);
  if (withText.length === 0) return null;

  const half = Array.from(
    { length: Math.ceil(8 / withText.length) },
    () => withText,
  ).flat();

  // return
  return (
    <section id="reviews" className="py-12">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="page-title mb-2">{t("Client reviews")}</h2>
        <p className="mb-8 text-sm text-muted">
          {t("A review can be left only after a completed visit. Hover to pause the ticker.")}</p>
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
                <ReviewCardComponent key={`${review.id}-${index}`} review={review} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReviewsSectionComponent;
