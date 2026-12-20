import Link from "next/link";
import { PencilLine } from "lucide-react";
import { getPreferences } from "@/entities/preference";
import { isConsultation, listServices, recommendServices } from "@/entities/service";
import { OnboardingForm } from "@/features/onboarding";
import { getPreferredLocationId, listLocations } from "@/entities/location";
import { listMasterDirectory, matchMasters } from "@/entities/master";
import { getMasterRatings } from "@/entities/review";
import { requireUser } from "@/shared/services/auth/session.service";
import {
  frequencyLabels,
  goalLabels,
  intensityLabels,
  painFocusLabels,
  timeOfDayLabels,
  type PainFocus,
  type VisitFrequency,
} from "@/shared/constants/wellness.constants";
import { Badge } from "@/shared/ui";
import { PaidOffers } from "@/widgets/paid-offers";
import { ServicePicks } from "@/widgets/service-picks";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type OnboardingPageProps = { edit?: boolean };

// component
export async function OnboardingPage({ edit }: OnboardingPageProps) {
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
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="page-title">{t("Підбір масажу")}</h1>
          <p className="text-sm text-muted">{t("6 коротких питань, менше хвилини. Відповіді можна змінити будь-коли.")}</p>
        </div>
        <OnboardingForm initial={preferences} cities={locations.map((l) => ({ id: l.id, city: l.city }))} initialCity={preferredCity} />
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
          <h1 className="page-title">{t("Ваші рекомендації")}</h1>
          <div className="flex flex-wrap gap-2">
            {preferences.goals.map((goal) => (
              <Badge key={goal}>{t(goalLabels[goal])}</Badge>
            ))}
            <Badge>{t(intensityLabels[preferences.intensity])}</Badge>
            <Badge>{t(frequencyLabels[preferences.frequencyDays as VisitFrequency] ?? `Кожні ${preferences.frequencyDays} дн.`)}</Badge>
            <Badge>{t(timeOfDayLabels[preferences.timeOfDay])}</Badge>
          </div>
        </div>
        <Link href="/dashboard/onboarding?edit=1" className="btn-outline">
          <PencilLine className="size-4" /> {t("Змінити відповіді")}</Link>
      </div>
      <ServicePicks picks={picks} />
      {masterPicks.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("Майстри для вас")}{cityName ? t(" у місті {cityName}", { cityName: t(cityName) }) : ""}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {masterPicks.map((m) => (
              <article key={m.id} className="card flex gap-3">
                <img src={`/api/masters/${m.id}/photo`} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 space-y-1">
                  <Link href={`/masters/${m.id}`} className="block truncate font-semibold hover:text-brand">
                    {t(m.name)}
                  </Link>
                  <p className="text-xs text-muted">
                    {t(m.specialty)}
                    {ratings.get(m.id) ? ` · ★ ${ratings.get(m.id)!.average.toFixed(1)}` : ""}
                  </p>
                  <p className="text-xs">{m.painFocus.slice(0, 2).map((f) => t(painFocusLabels[f as PainFocus] ?? f)).join(", ")}</p>
                  <Link href={`/dashboard/book?master=${m.id}`} className="text-sm font-medium text-brand">
                    {t("Записатися →")}</Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <PaidOffers consultationServiceId={consultation?.id} />
    </div>
  );
}
