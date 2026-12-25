import { listActiveMasters, listMasterDirectory } from "@/entities/master";
import {
  getMasterRatings,
  getServiceRatings,
  listLatestReviews,
  summarizeRatings,
} from "@/entities/review";
import { listPackages } from "@/entities/package";
import { Reveal } from "@/shared/ui";
import { ServiceCatalogComponent } from "@/entities/service/ui/service-catalog";
import { listServices } from "@/entities/service";
import { listPartners, listProducts } from "@/entities/shop";
import { CtaSectionComponent } from "@/modules/landing/elements/cta-section";
import { FaqSectionComponent } from "@/modules/landing/elements/faq-section";
import { FeaturesSectionComponent } from "@/modules/landing/elements/features-section";
import { HeroSectionComponent } from "@/modules/landing/elements/hero-section";
import { LoyaltySectionComponent } from "@/modules/landing/elements/loyalty-section";
import { MastersSectionComponent } from "@/modules/landing/elements/masters-section";
import { PackagesSectionComponent } from "@/modules/landing/elements/packages-section";
import { PartnersSectionComponent } from "@/modules/landing/elements/partners-section";
import { ReviewsSectionComponent } from "@/modules/landing/elements/reviews-section";
import { RitualsSectionComponent } from "@/modules/landing/elements/rituals-section";
import { StepsSectionComponent } from "@/modules/landing/elements/steps-section";

// module
const LandingModule = async () => {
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
    <StepsSectionComponent key="steps" />,
    <ServiceCatalogComponent key="services" services={ratedServices} />,
    <PackagesSectionComponent key="packages" packages={landingPackages} />,
    <RitualsSectionComponent key="rituals" />,
    <MastersSectionComponent key="masters" masters={mastersView} total={directory.length} cities={cityNames} />,
  ];

  const revealedAfterPartners = [
    <FeaturesSectionComponent key="features" />,
    <LoyaltySectionComponent key="loyalty" />,
    <ReviewsSectionComponent key="reviews" reviews={reviews} />,
    <FaqSectionComponent key="faq" />,
  ];

  // return
  return (
    <main id="content">
      <HeroSectionComponent
        rating={summary.average}
        reviewsTotal={summary.total}
        mastersTotal={masters.length}
        servicesTotal={services.length}
      />
      {revealed.map((section) => (
        <Reveal key={section.key}>{section}</Reveal>
      ))}
      <PartnersSectionComponent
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
      <CtaSectionComponent />
    </main>
  );
};

export default LandingModule;
