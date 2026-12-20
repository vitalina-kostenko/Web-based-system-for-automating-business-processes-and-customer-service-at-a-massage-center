import { listAppointments } from "@/entities/appointment";
import { getMasterByUserId } from "@/entities/master";
import { listReviewedAppointmentIds } from "@/entities/review";
import { getClientRatingSummaries, listAllRatedAppointmentIds } from "@/entities/client-rating";
import { requireUser } from "@/shared/services/auth/session.service";
import {
  AppointmentsList,
  AppointmentTabs,
  EmptyAppointments,
  type AppointmentTab,
} from "@/widgets/appointments-list";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type AppointmentsPageProps = {
  scope: "mine" | "all" | "master";
  tab?: string;
};

const titles = { mine: "Мої записи", all: "Всі записи", master: "Мої сеанси" };
const paths = { mine: "/dashboard/appointments", all: "/dashboard/admin/appointments", master: "/dashboard/staff/appointments" };

// component
export async function AppointmentsPage({ scope, tab }: AppointmentsPageProps) {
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
  // return
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="page-title">{t(titles[view])}</h1>
      <AppointmentTabs active={active} basePath={paths[view]} />
      {items.length ? (
        <AppointmentsList items={items} manage={manage} reviewedIds={reviewedIds} clientRatings={clientRatings} ratedIds={ratedIds} />
      ) : (
        <EmptyAppointments showAction={view === "mine" && active === "upcoming"} />
      )}
    </div>
  );
}
