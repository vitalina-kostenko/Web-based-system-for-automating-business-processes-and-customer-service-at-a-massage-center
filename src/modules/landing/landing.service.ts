import { unstable_cache } from "next/cache";
import { listMasterDirectory } from "@/entities/master";
import { listPackages } from "@/entities/package";
import { getMasterRatings, getServiceRatings, listLatestReviews } from "@/entities/review";
import { listServices } from "@/entities/service";
import { listPartners, listProducts } from "@/entities/shop";

// constant
const FRESH_SECONDS = 60;
const REVIEWS_SHOWN = 8;

const readLanding = unstable_cache(
  async () => {
    const [services, directory, ratings, reviews, packages, serviceRatings, partners, usedProducts] = await Promise.all([
      listServices(),
      listMasterDirectory(),
      getMasterRatings(),
      listLatestReviews(REVIEWS_SHOWN),
      listPackages(),
      getServiceRatings(),
      listPartners({ officialOnly: true }),
      listProducts({ usedOnly: true }),
    ]);

    return { services, directory, ratings: [...ratings], reviews, packages, serviceRatings: [...serviceRatings], partners, usedProducts };
  },
  ["landing"],
  { revalidate: FRESH_SECONDS },
);

export async function loadLanding() {
  const data = await readLanding();

  return {
    ...data,
    ratings: new Map(data.ratings),
    serviceRatings: new Map(data.serviceRatings),
    reviews: data.reviews.map((review) => ({ ...review, createdAt: new Date(review.createdAt) })),
  };
}
