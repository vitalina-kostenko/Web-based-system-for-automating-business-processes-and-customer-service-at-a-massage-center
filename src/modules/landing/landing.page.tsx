import { listActiveMasters, listMasterDirectory } from "@/entities/master";
import {
  getMasterRatings,
  getServiceRatings,
  listLatestReviews,
  summarizeRatings,
} from "@/entities/review";
import { listPackages } from "@/entities/package";
import { Reveal } from "@/shared/ui";
import { listServices, ServiceCatalog } from "@/entities/service";
import { listPartners, listProducts } from "@/entities/shop";
import {
  CtaSection,
  FaqSection,
  FeaturesSection,
  HeroSection,
  LoyaltySection,
  MastersSection,
  PackagesSection,
  PartnersSection,
  ReviewsSection,
  RitualsSection,
  StepsSection,
} from "./elements";

// component
export async function LandingPage() {
  const [
    services,
    masters,
    ratings,
    reviews,
    packages,
    serviceRatings,
    partners,
    usedProducts,
  ] = await Promise.all([
    listServices(),
    listActiveMasters(),
    getMasterRatings(),
    listLatestReviews(8),
    listPackages(),
    getServiceRatings(),
    listPartners({ officialOnly: true }),
    listProducts({ usedOnly: true }),
  ]);
  const ratedServices = services.map((s) => ({
    ...s,
    rating: serviceRatings.get(s.id),
  }));
  const featured = [...packages].sort(
    (a, b) => Number(b.highlight) - Number(a.highlight),
  );
  const landingPackages =
    featured.length >= 3 ? [featured[1], featured[0], featured[2]] : featured;
  const summary = summarizeRatings(ratings.values());
  const directory = await listMasterDirectory();
  const cityNames = [
    ...new Set(directory.map((m) => m.city).filter(Boolean)),
  ] as string[];
  const mastersView = [...directory]
    .sort(
      (a, b) =>
        (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0) ||
        b.experienceYears - a.experienceYears,
    )
    .filter(
      (m, i, all) => all.findIndex((x) => x.city === m.city) === i || i < 3,
    )
    .slice(0, 6)
    .map((m) => ({
      ...m,
      rating: ratings.get(m.id)?.average,
      reviews: ratings.get(m.id)?.total,
    }));
  const revealed = [
    <StepsSection key="steps" />,
    <ServiceCatalog key="services" services={ratedServices} />,
    <PackagesSection key="packages" packages={landingPackages} />,
    <RitualsSection key="rituals" />,
    <MastersSection key="masters" masters={mastersView} total={directory.length} cities={cityNames} />,
  ];
  const revealedAfterPartners = [
    <FeaturesSection key="features" />,
    <LoyaltySection key="loyalty" />,
    <ReviewsSection key="reviews" reviews={reviews} />,
    <FaqSection key="faq" />,
  ];
  // return
  return (
    <main>
      <HeroSection
        rating={summary.average}
        reviewsTotal={summary.total}
        mastersTotal={masters.length}
        servicesTotal={services.length}
      />
      {revealed.map((section) => (
        <Reveal key={section.key}>{section}</Reveal>
      ))}
      <PartnersSection
        partners={partners.map((p) => ({ id: p.id, name: p.name, description: p.description, demo: p.demo }))}
        products={usedProducts.map(({ product }) => ({
          id: product.id,
          name: product.name,
          category: product.category,
          usedFor: product.usedFor,
        }))}
      />
      {revealedAfterPartners.map((section) => (
        <Reveal key={section.key}>{section}</Reveal>
      ))}
      <CtaSection />
    </main>
  );
}
