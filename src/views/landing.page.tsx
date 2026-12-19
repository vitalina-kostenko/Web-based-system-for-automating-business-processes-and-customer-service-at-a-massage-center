import { listActiveMasters } from "@/entities/master";
import { getMasterRatings, listLatestReviews, summarizeRatings } from "@/entities/review";
import { listServices } from "@/entities/service";
import {
  LandingCta,
  LandingFaq,
  LandingFeatures,
  LandingFooter,
  LandingHeader,
  LandingHero,
  LandingLoyalty,
  LandingMasters,
  LandingReviews,
  LandingServices,
  LandingSteps,
} from "@/widgets/landing";

// page
export async function LandingPage() {
  const [services, masters, ratings, reviews] = await Promise.all([
    listServices(),
    listActiveMasters(),
    getMasterRatings(),
    listLatestReviews(3),
  ]);
  const summary = summarizeRatings(ratings.values());
  const mastersView = masters.map((master) => {
    const rating = ratings.get(master.id);
    return { id: master.id, name: master.name, specialty: master.specialty, rating: rating?.average, reviews: rating?.total };
  });
  // return
  return (
    <>
      <LandingHeader />
      <main>
        <LandingHero
          rating={summary.average}
          reviewsTotal={summary.total}
          mastersTotal={masters.length}
          servicesTotal={services.length}
        />
        <LandingSteps />
        <LandingServices services={services} />
        <LandingMasters masters={mastersView} />
        <LandingFeatures />
        <LandingLoyalty />
        <LandingReviews reviews={reviews} />
        <LandingFaq />
        <LandingCta />
      </main>
      <LandingFooter />
    </>
  );
}
