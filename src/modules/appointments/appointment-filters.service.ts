import { STATUS_LABELS, type IAppointmentView } from "@/entities/appointment";
import { cityOptions, listLocations } from "@/entities/location";
import { listMastersWithSchedule } from "@/entities/master";
import { PAYMENT_STATES, TAB_STATUSES } from "@/modules/appointments/appointments.constants";
import type { AppointmentTab } from "@/modules/appointments/elements/appointment-tabs";
import type { IFilterField } from "@/shared/components/filter-bar";
import type { TFunction } from "@/shared/i18n";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { inDates, matchesText, type Filters } from "@/shared/utils/filters.util";

// interface
interface IContext { view: "mine" | "all" | "master"; tab: AppointmentTab; t: TFunction; now: Date }

export function appointmentTab(item: IAppointmentView, now: Date): AppointmentTab {
  if (item.status === "cancelled") return "cancelled";

  return item.status === "completed" || item.endsAt < now ? "past" : "upcoming";
}

export const hasFilters = (filters: Filters) => Object.keys(filters).some((name) => name !== "tab" && name !== "show");

export async function filterAppointments(source: IAppointmentView[], filters: Filters, context: IContext) {
  const { view, tab, t, now } = context;
  const inTab = source.filter((item) => appointmentTab(item, now) === tab);
  const services = [...new Map(source.map((item) => [item.serviceId, item.serviceName])).entries()].map(([value, label]) => ({ value, label }));
  const [masters, locations] = view === "all" ? await Promise.all([listMastersWithSchedule(), listLocations()]) : [[], []];
  const cityOf = new Map(masters.map((master) => [master.id, master.locationId]));
  const inCity = masters.filter((master) => !filters.city || master.locationId === filters.city);

  const found = inTab.filter(
    (item) =>
      matchesText(filters.q, item.clientName, t(item.clientName), item.clientEmail) &&
      inDates(todayIso(item.startsAt), filters.from, filters.to) &&
      (!filters.status || item.status === filters.status) &&
      (!filters.payment || item.paymentStatus === filters.payment) &&
      (!filters.service || item.serviceId === filters.service) &&
      (view !== "all" || ((!filters.city || cityOf.get(item.masterId) === filters.city) && (!filters.master || item.masterId === filters.master))),
  );

  if (tab === "upcoming") found.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Client name or email" },
    { kind: "date", name: "from", placeholder: "From date", max: filters.to },
    { kind: "date", name: "to", placeholder: "To date", min: filters.from },
    ...(TAB_STATUSES[tab].length ? [{ kind: "select" as const, name: "status", all: "Any status", options: TAB_STATUSES[tab].map((value) => ({ value, label: STATUS_LABELS[value] })) }] : []),
    { kind: "select", name: "payment", all: "Any payment", options: PAYMENT_STATES },
    { kind: "select", name: "service", all: "All services", options: services },
    ...(view === "all"
      ? [
          { kind: "select" as const, name: "city", all: "All cities", options: cityOptions(locations), clears: ["master"] },
          { kind: "select" as const, name: "master", all: "All masters", options: inCity.map((master) => ({ value: master.id, label: master.name })) },
        ]
      : []),
  ];

  return { found, fields };
}
