import type { FC } from "react";
import { listAppointments } from "@/entities/appointment";
import { getMasterByUserId, isAwayOn, listTimeOff } from "@/entities/master";
import { listAdvice, listMasterNotes } from "@/entities/visit-note";
import { listReviewedAppointmentIds } from "@/entities/review";
import { getClientRatingSummaries, listAllRatedAppointmentIds } from "@/entities/client-rating";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { appointmentTab, filterAppointments, hasFilters } from "@/modules/appointments/appointment-filters.service";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent } from "@/shared/components/filter-bar";
import { ShowMoreComponent } from "@/shared/components/show-more";
import { shownCount, type Filters } from "@/shared/utils/filters.util";
import { APPOINTMENT_PATHS, APPOINTMENT_TITLES, APPOINTMENTS_STEP } from "@/modules/appointments/appointments.constants";
import { AppointmentItemsComponent } from "@/modules/appointments/elements/appointment-items";
import { AppointmentTabsComponent, type AppointmentTab } from "@/modules/appointments/elements/appointment-tabs";
import { EmptyAppointmentsComponent } from "@/modules/appointments/elements/empty-appointments";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps {
  scope: "mine" | "all" | "master";
  tab?: string;
  filters?: Filters;
}

// module
const AppointmentsModule: FC<Readonly<IProps>> = async (props) => {
  const { scope, tab, filters = {} } = props;
  const t = await getT();
  const user = await requireUser();
  const view = scope === "all" && user.role === "admin" ? "all" : scope === "master" && user.role === "staff" ? "master" : "mine";
  const manage = view !== "mine";
  const master = view === "master" ? await getMasterByUserId(user.id) : null;
  const active: AppointmentTab = tab === "past" || tab === "cancelled" ? tab : "upcoming";
  const now = new Date();
  const reviewedIds = manage ? [] : await listReviewedAppointmentIds(user.id);

  const source =
    view === "all"
      ? await listAppointments()
      : view === "master"
        ? master
          ? await listAppointments({ masterId: master.id })
          : []
        : await listAppointments({ userId: user.id });

  const { found, fields } = manage
    ? await filterAppointments(source, filters, { view, tab: active, t, now })
    : { found: source.filter((item) => appointmentTab(item, now) === active), fields: [] };

  const items = manage ? found.slice(0, shownCount(filters, APPOINTMENTS_STEP)) : found;

  const [clientRatings, ratedIds] = manage
    ? await Promise.all([
        getClientRatingSummaries(items.map((item) => item.clientId)),
        listAllRatedAppointmentIds(items.map((item) => item.id)),
      ])
    : [undefined, []];

  const [timeOff, notes, advice] = await Promise.all([
    listTimeOff(),
    master ? listMasterNotes(master.id) : undefined,
    manage ? undefined : listAdvice(user.id),
  ]);

  const awayIds = items
    .filter((item) => item.startsAt > now && (item.status === "pending" || item.status === "confirmed") && isAwayOn(timeOff, item.masterId, todayIso(item.startsAt)))
    .map((item) => item.id);

  // return
  return (
    <div className="w-full space-y-6">
      <PageTitle>{t(APPOINTMENT_TITLES[view])}</PageTitle>
      <AppointmentTabsComponent active={active} basePath={APPOINTMENT_PATHS[view]} filters={filters} />
      {manage && <FilterBarComponent key={active} fields={fields} found={found.length} />}
      {manage && found.length === 0 && hasFilters(filters) ? (
        <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>
      ) : items.length ? (
        <AppointmentItemsComponent items={items} manage={manage} reviewedIds={reviewedIds} clientRatings={clientRatings} ratedIds={ratedIds} awayIds={awayIds} notes={notes} advice={advice} />
      ) : (
        <EmptyAppointmentsComponent showAction={view === "mine" && active === "upcoming"} />
      )}
      <ShowMoreComponent path={APPOINTMENT_PATHS[view]} filters={filters} shown={items.length} total={found.length} step={APPOINTMENTS_STEP} />
    </div>
  );
};

export default AppointmentsModule;
