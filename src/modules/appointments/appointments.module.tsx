import type { FC } from "react";
import { listAppointments } from "@/entities/appointment";
import { getMasterByUserId, isAwayOn, listTimeOff } from "@/entities/master";
import { listAdvice, listMasterNotes } from "@/entities/visit-note";
import { listReviewedAppointmentIds } from "@/entities/review";
import { getClientRatingSummaries, listAllRatedAppointmentIds } from "@/entities/client-rating";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { APPOINTMENT_PATHS, APPOINTMENT_TITLES } from "@/modules/appointments/appointments.constants";
import { AppointmentItemsComponent } from "@/modules/appointments/elements/appointment-items";
import { AppointmentTabsComponent, type AppointmentTab } from "@/modules/appointments/elements/appointment-tabs";
import { EmptyAppointmentsComponent } from "@/modules/appointments/elements/empty-appointments";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps {
  scope: "mine" | "all" | "master";
  tab?: string;
}

// module
const AppointmentsModule: FC<Readonly<IProps>> = async (props) => {
  const { scope, tab } = props;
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

  const [clientRatings, ratedIds] = manage
    ? await Promise.all([
        getClientRatingSummaries(source.map((item) => item.clientId)),
        listAllRatedAppointmentIds(source.map((item) => item.id)),
      ])
    : [undefined, []];

  const items = source.filter((item) => {
    if (active === "cancelled") return item.status === "cancelled";
    if (item.status === "cancelled") return false;
    const isPast = item.status === "completed" || item.endsAt < now;

    return active === "past" ? isPast : !isPast;
  });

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
      <AppointmentTabsComponent active={active} basePath={APPOINTMENT_PATHS[view]} />
      {items.length ? (
        <AppointmentItemsComponent items={items} manage={manage} reviewedIds={reviewedIds} clientRatings={clientRatings} ratedIds={ratedIds} awayIds={awayIds} notes={notes} advice={advice} />
      ) : (
        <EmptyAppointmentsComponent showAction={view === "mine" && active === "upcoming"} />
      )}
    </div>
  );
};

export default AppointmentsModule;
