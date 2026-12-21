import type { FC } from "react";
import Link from "next/link";
import { PencilLine } from "lucide-react";
import { getPreferences } from "@/entities/preference";
import { isConsultation, listServices, recommendServices } from "@/entities/service";
import { OnboardingFormComponent } from "@/modules/onboarding/elements/onboarding-form";
import { getPreferredLocationId, listLocations } from "@/entities/location";
import { listMasterDirectory, matchMasters } from "@/entities/master";
import { getMasterRatings } from "@/entities/review";
import { requireUser } from "@/shared/services/auth/session.service";
import {
  FREQUENCY_LABELS,
  GOAL_LABELS,
  INTENSITY_LABELS,
  PAIN_FOCUS_LABELS,
  TIME_OF_DAY_LABELS,
  type PainFocus,
  type VisitFrequency,
} from "@/shared/constants/wellness.constants";
import { Badge, Card, PageTitle } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { PaidOffersComponent } from "@/modules/onboarding/elements/paid-offers";
import { ServicePicksComponent } from "@/modules/onboarding/elements/service-picks";

// interface
interface IProps { edit?: boolean }

// module
const OnboardingModule: FC<Readonly<IProps>> = async (props) => {
  const { edit } = props;
  const t = await getT();
  const user = await requireUser();

  const [preferences, services, locations, preferredCity] = await Promise.all([
    getPreferences(user.id),
    listServices(),
    listLocations(),
    getPreferredLocationId(user.id),
  ]);

  if (!preferences || edit) {
    // return
    return (
      <div className="w-full space-y-6">
        <div>
          <PageTitle>{t("Massage quiz")}</PageTitle>
          <p className="text-sm text-muted">{t("6 short questions, under a minute. You can change your answers at any time.")}</p>
        </div>
        <OnboardingFormComponent initial={preferences} cities={locations.map((l) => ({ id: l.id, city: l.city }))} initialCity={preferredCity} />
      </div>
    );
  }

  const picks = recommendServices(services, preferences);
  const [cityMasters, ratings] = await Promise.all([listMasterDirectory({ locationId: preferredCity ?? undefined }), getMasterRatings()]);
  const masterPicks = matchMasters(cityMasters, { goals: preferences.goals, locationId: preferredCity, ratings });
  const cityName = locations.find((l) => l.id === preferredCity)?.city;
  const consultation = services.find(isConsultation);

  // return
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <PageTitle>{t("Your recommendations")}</PageTitle>
          <div className="flex flex-wrap gap-2">
            {preferences.goals.map((goal) => (
              <Badge key={goal}>{t(GOAL_LABELS[goal])}</Badge>
            ))}
            <Badge>{t(INTENSITY_LABELS[preferences.intensity])}</Badge>
            <Badge>{t(FREQUENCY_LABELS[preferences.frequencyDays as VisitFrequency] ?? `Every ${preferences.frequencyDays} d.`)}</Badge>
            <Badge>{t(TIME_OF_DAY_LABELS[preferences.timeOfDay])}</Badge>
          </div>
        </div>
        <Link href="/dashboard/onboarding?edit=1" className="btn-outline">
          <PencilLine className="size-4" /> {t("Change answers")}</Link>
      </div>
      <ServicePicksComponent picks={picks} />
      {masterPicks.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("Masters for you")}{cityName ? ` ${t("in {cityName}", { cityName: t(cityName) })}` : ""}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {masterPicks.map((m) => (
              <Card as="article" className="flex gap-3" key={m.id}>
                <img src={`/api/masters/${m.id}/photo`} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 space-y-1">
                  <Link href={`/masters/${m.id}`} className="block truncate font-semibold hover:text-brand">
                    {t(m.name)}
                  </Link>
                  <p className="text-xs text-muted">
                    {t(m.specialty)}
                    {ratings.get(m.id) ? ` · ★ ${ratings.get(m.id)!.average.toFixed(1)}` : ""}
                  </p>
                  <p className="text-xs">{m.painFocus.slice(0, 2).map((f) => t(PAIN_FOCUS_LABELS[f as PainFocus] ?? f)).join(", ")}</p>
                  <Link href={`/dashboard/book?master=${m.id}`} className="text-sm font-medium text-brand">
                    {t("Book now →")}</Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <PaidOffersComponent consultationServiceId={consultation?.id} />
    </div>
  );
};

export default OnboardingModule;
