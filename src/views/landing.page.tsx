import { listActiveMasters } from "@/entities/master";
import { getMasterRatings, getServiceRatings, listLatestReviews, summarizeRatings } from "@/entities/review";
import { listPackages } from "@/entities/package";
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
  LandingPackages,
  LandingReviews,
  LandingServices,
  LandingSteps,
} from "@/widgets/landing";

// page
export async function LandingPage() {
  const [services, masters, ratings, reviews, packages, serviceRatings] = await Promise.all([
    listServices(),
    listActiveMasters(),
    getMasterRatings(),
    listLatestReviews(3),
    listPackages(),
    getServiceRatings(),
  ]);
  const ratedServices = services.map((s) => ({ ...s, rating: serviceRatings.get(s.id) }));
  // На головній показуємо найпопулярніший пакет посередині.
  const featured = [...packages].sort((a, b) => Number(b.highlight) - Number(a.highlight));
  const landingPackages = featured.length >= 3 ? [featured[1], featured[0], featured[2]] : featured;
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
        <LandingServices services={ratedServices} />
        <LandingPackages packages={landingPackages} />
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
