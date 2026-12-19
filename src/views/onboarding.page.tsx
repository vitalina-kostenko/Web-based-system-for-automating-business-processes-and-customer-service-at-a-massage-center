import Link from "next/link";
import { PencilLine } from "lucide-react";
import { getPreferences } from "@/entities/preference";
import { isConsultation, listServices, recommendServices } from "@/entities/service";
import { OnboardingForm } from "@/features/onboarding";
import { requireUser } from "@/shared/lib/auth/session.service";
import {
  frequencyLabels,
  goalLabels,
  intensityLabels,
  timeOfDayLabels,
  type VisitFrequency,
} from "@/shared/config/wellness.config";
import { Badge } from "@/shared/ui";
import { PaidOffers } from "@/widgets/paid-offers";
import { ServicePicks } from "@/widgets/service-picks";

// interface
type OnboardingPageProps = { edit?: boolean };

// page
export async function OnboardingPage({ edit }: OnboardingPageProps) {
  const user = await requireUser();
  const [preferences, services] = await Promise.all([getPreferences(user.id), listServices()]);

  if (!preferences || edit) {
    // return
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="page-title">Підбір масажу</h1>
          <p className="text-sm text-muted">5 питань, менше хвилини. Відповіді можна змінити будь-коли.</p>
        </div>
        <OnboardingForm initial={preferences} />
      </div>
    );
  }

  const picks = recommendServices(services, preferences);
  const consultation = services.find(isConsultation);
  // return
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 className="page-title">Ваші рекомендації</h1>
          <div className="flex flex-wrap gap-2">
            {preferences.goals.map((goal) => (
              <Badge key={goal}>{goalLabels[goal]}</Badge>
            ))}
            <Badge>{intensityLabels[preferences.intensity]}</Badge>
            <Badge>{frequencyLabels[preferences.frequencyDays as VisitFrequency] ?? `Кожні ${preferences.frequencyDays} дн.`}</Badge>
            <Badge>{timeOfDayLabels[preferences.timeOfDay]}</Badge>
          </div>
        </div>
        <Link href="/dashboard/onboarding?edit=1" className="btn-outline">
          <PencilLine className="size-4" /> Змінити відповіді
        </Link>
      </div>
      <ServicePicks picks={picks} />
      <PaidOffers consultationServiceId={consultation?.id} />
    </div>
  );
}
