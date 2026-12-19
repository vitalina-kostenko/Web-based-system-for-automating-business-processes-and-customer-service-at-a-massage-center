import { listActiveMasters, listMasterDirectory } from "@/entities/master";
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
  const directory = await listMasterDirectory();
  const cityNames = [...new Set(directory.map((m) => m.city).filter(Boolean))] as string[];
  // На головній — 6 найкращих: спершу з відгуками, далі найдосвідченіші, з різних міст.
  const mastersView = [...directory]
    .sort((a, b) => (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0) || b.experienceYears - a.experienceYears)
    .filter((m, i, all) => all.findIndex((x) => x.city === m.city) === i || i < 3)
    .slice(0, 6)
    .map((m) => ({ ...m, rating: ratings.get(m.id)?.average, reviews: ratings.get(m.id)?.total }));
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
        <LandingMasters masters={mastersView} total={directory.length} cities={cityNames} />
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
