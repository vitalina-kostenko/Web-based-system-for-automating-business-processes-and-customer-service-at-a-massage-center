import { Star } from "lucide-react";

// interface
type LandingReviewsProps = {
  reviews: { id: string; rating: number; comment: string | null; masterName: string; createdAt: Date }[];
};

// component
export function LandingReviews({ reviews }: LandingReviewsProps) {
  if (reviews.length === 0) return null;
  // return
  return (
    <section id="reviews" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-2">Відгуки клієнтів</h2>
      <p className="mb-8 text-sm text-muted">Відгук можна залишити лише після завершеного візиту, тому вони справжні.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {reviews.map((review) => (
          <figure key={review.id} className="card flex flex-col gap-3">
            <div className="flex gap-0.5" aria-label={`Оцінка ${review.rating} з 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className={i < review.rating ? "size-4 fill-warn text-warn" : "size-4 text-border"} />
              ))}
            </div>
            <blockquote className="flex-1 text-sm">{review.comment}</blockquote>
            <figcaption className="text-xs text-muted">
              Майстер: {review.masterName} · {review.createdAt.toLocaleDateString("uk-UA", { month: "long", year: "numeric" })}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
