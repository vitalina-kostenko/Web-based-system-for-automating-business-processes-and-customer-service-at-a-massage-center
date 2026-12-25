import type { FC } from "react";
import Link from "next/link";
import { listLocations } from "@/entities/location";
import { listMastersWithSchedule } from "@/entities/master";
import { isAwayOn, type TimeOffRow } from "@/entities/master";
import { listAppointments } from "@/entities/appointment";
import { TimeOffComponent } from "@/modules/admin-masters/elements/time-off";
import { TIME_OFF_LABELS } from "@/shared/constants/time-off.constants";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { ScheduleFormComponent } from "@/modules/admin-masters/elements/schedule-form";
import { MASTER_STATES } from "@/modules/admin-masters/admin-masters.constants";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { hrefWith, matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";
import { summarizeSchedule } from "@/modules/admin-masters/schedule-summary.util";
import { Card, PageTitle } from "@/shared/ui";

// interface
interface IProps { filters: Filters }

// module
const AdminMastersModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const { city, master: masterId } = filters;
  const t = await getT();
  await requireAdmin();
  const [all, locations] = await Promise.all([listMastersWithSchedule(), listLocations()]);
  const location = locations.find((l) => l.id === city) ?? locations[0];
  const everywhere = Boolean(filters.q) && !city;
  const inCity = location && !everywhere ? all.filter((m) => m.locationId === location.id || (!m.locationId && location === locations[0])) : all;
  const today = todayIso();
  const masters = inCity.filter((master) => matchesText(filters.q, master.name, t(master.name), t(master.specialty)) && (!filters.state || Boolean(isAwayOn(master.timeOff, master.id, today)) === (filters.state === "away")));

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Master or specialisation" },
    { kind: "select", name: "state", all: "All masters", options: MASTER_STATES },
  ];

  const selected = masters.find((m) => m.id === masterId) ?? masters[0];
  const now = new Date();

  const open = selected
    ? (await listAppointments({ masterId: selected.id })).filter((visit) => visit.startsAt > now && (visit.status === "pending" || visit.status === "confirmed"))
    : [];

  const periods = (selected?.timeOff ?? [])
    .filter((period: TimeOffRow) => period.toDate >= today)
    .map((period) => ({ ...period, bookings: open.filter((visit) => isAwayOn([period], visit.masterId, todayIso(visit.startsAt))).length }));


  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Masters and working hours")}</PageTitle>
      {locations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {locations.map((l) => (
            <Link key={l.id} href={hrefWith("/dashboard/admin/masters", filters, { city: l.id, master: undefined })} className={l.id === location?.id && !everywhere ? "chip-link chip-active" : "chip-link"}>
              {t(l.city)} · {all.filter((m) => m.locationId === l.id).length}
            </Link>
          ))}
        </div>
      )}
      <FilterBarComponent fields={fields} found={masters.length} />
      {masters.length === 0 && <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
      <div className="grid items-start gap-4 [&>*]:min-w-0 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {masters.length > 0 && <Card as="ul" className="space-y-1 p-2" aria-label={t("Masters")}>
          {masters.map((master) => {
            const summary = summarizeSchedule(master.schedule);
            const active = master.id === selected?.id;
            const away = isAwayOn(master.timeOff, master.id, today);

            return (
              <li key={master.id}>
                <Link
                  href={hrefWith("/dashboard/admin/masters", filters, { city: everywhere ? undefined : location?.id, master: master.id })}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={cn("flex items-center gap-3 rounded-xl p-3 transition-colors", active ? "bg-soft" : "hover:bg-soft")}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/15 font-semibold text-brand">
                    {master.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t(master.name)}</span>
                    <span className="block truncate text-sm text-muted">
                      {away ? `${t(TIME_OFF_LABELS[away.reason])} · ` : ""}
                      {summary
                        ? `${summary.days.map((d) => t(d)).join(summary.isRange ? "-" : ", ")}${summary.hours ? ` · ${summary.hours}` : ""}`
                        : t("Schedule not set")}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </Card>}
        {selected && (
          <Card as="section" className="space-y-5 lg:sticky lg:top-6" key={selected.id}>
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand/15 text-lg font-semibold text-brand">
                {selected.name.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{t(selected.name)}</h2>
                <p className="truncate text-sm text-muted">{t(selected.specialty)}</p>
              </div>
            </div>
            <Link href={`/dashboard/admin/masters/${selected.id}`} className="inline-block text-sm text-brand">
              {t("Profile, photo, certificates →")}</Link>
            <div className="border-t border-border pt-4">
              <h3 className="mb-3 text-sm font-medium text-muted">{t("Working days and hours")}</h3>
              <ScheduleFormComponent masterId={selected.id} schedule={selected.schedule} />
            </div>
            <div className="border-t border-border pt-4">
              <h3 className="mb-3 text-sm font-medium text-muted">{t("Vacations and days off")}</h3>
              <TimeOffComponent masterId={selected.id} today={today} periods={periods.map(({ id, fromDate, toDate, reason, bookings }) => ({ id, fromDate, toDate, reason, bookings }))} />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AdminMastersModule;
