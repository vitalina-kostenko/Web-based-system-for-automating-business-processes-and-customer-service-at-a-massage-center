import { computeReliability, isFreeFirstVisit, listAppointments } from "@/entities/appointment";
import { getUserLoyalty } from "@/entities/loyalty";
import { packageCreditsByService } from "@/entities/package";
import { getBalance } from "@/entities/wallet";
import { requireUser } from "@/shared/services/auth/session.service";
import { getMasterRatings, getServiceRatings } from "@/entities/review";
import { listMastersWithServices, listServices } from "@/entities/service";
import { BookingFormComponent } from "@/features/book-appointment";
import { getPreferredLocationId, listLocations } from "@/entities/location";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { serviceId?: string; date?: string; masterId?: string }

// component
async function BookPageComponent({ serviceId, date, masterId }: IProps = {}) {
  const t = await getT();
  const user = await requireUser();
  const [services, links, ratings, loyalty, history, walletBalance, packageCredits] = await Promise.all([
    listServices(),
    listMastersWithServices(),
    getMasterRatings(),
    getUserLoyalty(user.id),
    listAppointments({ userId: user.id }),
    getBalance(user.id),
    packageCreditsByService(user.id),
  ]);
  const [locations, preferredCity] = await Promise.all([listLocations(), getPreferredLocationId(user.id)]);
  const serviceRatings = await getServiceRatings();
  const { tier } = computeReliability(history);
  const freeFirstServiceIds = services
    .filter((s) => isFreeFirstVisit(s.tags, history.filter((h) => h.serviceId === s.id && h.status !== "cancelled").length))
    .map((s) => s.id);
  const masters: Record<string, { id: string; name: string; specialty: string; rating?: string; locationId: string | null; painFocus: string[] }[]> = {};
  for (const { serviceId, master } of links) {
    const rating = ratings.get(master.id);
    if (master.active) {
      (masters[serviceId] ??= []).push({
        id: master.id,
        name: master.name,
        specialty: master.specialty,
        locationId: master.locationId,
        painFocus: master.painFocus,
        rating: rating?.average.toFixed(1),
      });
    }
  }
  const initialService = services.some((s) => s.id === serviceId) ? serviceId : undefined;
  const targetMaster = masterId ? links.find((l) => l.master.id === masterId)?.master : undefined;
  const initialCity = targetMaster?.locationId ?? preferredCity ?? locations[0]?.id ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const initialDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today ? date : undefined;
  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Запис на масаж")}</PageTitle>
      <BookingFormComponent
        services={services.map((s) => ({ ...s, rating: serviceRatings.get(s.id)?.average }))}
        masters={masters}
        discountPercent={loyalty.discountPercent}
        initialServiceId={initialService}
        initialDate={initialDate}
        walletBalance={walletBalance}
        packageCredits={packageCredits}
        tier={tier}
        freeFirstServiceIds={freeFirstServiceIds}
        cities={locations.map((l) => ({ id: l.id, city: l.city }))}
        initialCity={initialCity}
        initialMasterId={targetMaster?.id}
      />
    </div>
  );
}

export default BookPageComponent;
