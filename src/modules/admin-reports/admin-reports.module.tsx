import type { FC } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listMastersWithSchedule } from "@/entities/master";
import { buildPayroll, listCompletedVisits, listRates, monthKey, rateFor } from "@/entities/payroll";
import { ReportFormComponent } from "@/modules/admin-reports/elements/report-form";
import { PayrollTableComponent } from "@/modules/admin-reports/elements/payroll-table";
import { cityOptions, listLocations } from "@/entities/location";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { hrefWith, matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { shiftMonth, toIso, todayIso } from "@/shared/utils/calendar-grid.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";

// interface
interface IProps { filters: Filters }

// module
const AdminReportsModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const requested = filters.month;
  await requireAdmin();
  const t = await getT();
  const locale = await getLocale();
  const current = monthKey(new Date());
  const month = requested && /^20\d{2}-(0[1-9]|1[0-2])$/.test(requested) && requested <= current ? requested : current;
  const [year, monthNumber] = month.split("-").map(Number);

  const move = (delta: number) => {
    const next = shiftMonth(year, monthNumber - 1, delta);

    return toIso(next.year, next.monthIndex, 1).slice(0, 7);
  };

  const [visits, rates, everyone, locations] = await Promise.all([listCompletedVisits(new Date(year, monthNumber - 1, 1), new Date(year, monthNumber, 1)), listRates(), listMastersWithSchedule(), listLocations()]);
  const masters = everyone.filter((master) => (!filters.city || master.locationId === filters.city) && matchesText(filters.q, master.name, t(master.name)));
  const payroll = buildPayroll(visits, rates);

  const rows = masters
    .map((master) => {
      const row = payroll.find((item) => item.masterId === master.id);

      return { masterId: master.id, name: master.name, visits: row?.visits ?? 0, revenue: row?.revenue ?? 0, base: row?.base ?? 0, pay: row?.pay ?? 0, percent: rateFor(rates, master.id, month), active: master.active };
    })
    .filter((row) => row.active || row.visits > 0)
    .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Master" },
    { kind: "select", name: "city", all: "All cities", options: cityOptions(locations) },
  ];

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Reports and pay")}</PageTitle>
      <ReportFormComponent today={todayIso()} monthStart={`${current}-01`} />
      <Card as="section" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-semibold">{t("Pay of masters")}</h2>
            <p className="text-sm text-muted">{t("A share of the full price of completed visits: discounts, promo codes and a free first visit do not reduce it. A new percentage works from the chosen month, earlier months do not change.")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={hrefWith("/dashboard/admin/reports", filters, { month: move(-1) })} scroll={false} className="btn-outline size-10 px-0" aria-label={t("Previous month")}>
              <ChevronLeft className="size-4" />
            </Link>
            <span className="min-w-36 text-center text-sm font-medium">
              {new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString(LOCALE_TAGS[locale], { month: "long", year: "numeric", timeZone: "UTC" })}
            </span>
            {month < current ? (
              <Link href={hrefWith("/dashboard/admin/reports", filters, { month: move(1) })} scroll={false} className="btn-outline size-10 px-0" aria-label={t("Next month")}>
                <ChevronRight className="size-4" />
              </Link>
            ) : (
              <span className="size-10" />
            )}
          </div>
        </div>
        <FilterBarComponent fields={fields} found={rows.length} />
        <PayrollTableComponent key={month} month={month} rows={rows} />
      </Card>
    </div>
  );
};

export default AdminReportsModule;
