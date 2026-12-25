import type { FC } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listAppointments } from "@/entities/appointment";
import { listMastersWithSchedule } from "@/entities/master";
import { cityOptions, listLocations } from "@/entities/location";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { hrefWith, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { DayCalendarComponent } from "@/modules/admin-calendar/elements/day-calendar";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { filters: Filters }

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// module
const AdminCalendarModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const { date } = filters;
  const t = await getT();
  const locale = await getLocale();
  await requireAdmin();
  const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : new Date();
  day.setHours(0, 0, 0, 0);
  const prev = new Date(day.getTime() - 86_400_000);
  const next = new Date(day.getTime() + 86_400_000);
  const [all, everyone, locations] = await Promise.all([listAppointments(), listMastersWithSchedule(), listLocations()]);
  const active = everyone.filter((master) => master.active && (!filters.city || master.locationId === filters.city));
  const masters = active.filter((master) => !filters.master || master.id === filters.master);

  const fields: IFilterField[] = [
    { kind: "date", name: "date", placeholder: "Pick a date" },
    { kind: "select", name: "city", all: "All cities", options: cityOptions(locations), clears: ["master"] },
    { kind: "select", name: "master", all: "All masters", options: active.map((master) => ({ value: master.id, label: master.name })) },
  ];

  const dayLink = (value?: string) => hrefWith("/dashboard/admin/calendar", filters, { date: value });
  const items = all.filter((item) => toIso(item.startsAt) === toIso(day));

  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <PageTitle>{t("Calendar")}</PageTitle>
          <p className="page-lead">{t("The schedule of all masters for the chosen day. Each column is one master, hours go from top to bottom.")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={dayLink(toIso(prev))} className="btn-outline size-10 px-0" aria-label={t("Previous day")}>
            <ChevronLeft className="size-4" />
          </Link>
          <span className="min-w-40 text-center text-sm font-medium">
            {day.toLocaleDateString(LOCALE_TAGS[locale], { weekday: "long", day: "numeric", month: "long" })}
          </span>
          <Link href={dayLink(toIso(next))} className="btn-outline size-10 px-0" aria-label={t("Next day")}>
            <ChevronRight className="size-4" />
          </Link>
          <Link href={dayLink()} className="btn-outline">
            {t("Today")}</Link>
        </div>
      </div>
      <FilterBarComponent fields={fields} />
      {masters.length ? <DayCalendarComponent date={day} masters={masters} items={items} /> : <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
    </div>
  );
};

export default AdminCalendarModule;
