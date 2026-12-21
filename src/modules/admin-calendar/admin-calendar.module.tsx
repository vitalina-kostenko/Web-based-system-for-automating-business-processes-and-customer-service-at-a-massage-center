import type { FC } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listAppointments } from "@/entities/appointment";
import { listMastersWithSchedule } from "@/entities/master";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { DayCalendarComponent } from "@/modules/admin-calendar/elements/day-calendar";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { date?: string }

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// module
const AdminCalendarModule: FC<Readonly<IProps>> = async (props) => {
  const { date } = props;
  const t = await getT();
  const locale = await getLocale();
  await requireAdmin();
  const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : new Date();
  day.setHours(0, 0, 0, 0);
  const prev = new Date(day.getTime() - 86_400_000);
  const next = new Date(day.getTime() + 86_400_000);
  const [all, masters] = await Promise.all([listAppointments(), listMastersWithSchedule()]);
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
          <Link href={`?date=${toIso(prev)}`} className="btn-outline size-10 px-0" aria-label={t("Previous day")}>
            <ChevronLeft className="size-4" />
          </Link>
          <span className="min-w-40 text-center text-sm font-medium">
            {day.toLocaleDateString(LOCALE_TAGS[locale], { weekday: "long", day: "numeric", month: "long" })}
          </span>
          <Link href={`?date=${toIso(next)}`} className="btn-outline size-10 px-0" aria-label={t("Next day")}>
            <ChevronRight className="size-4" />
          </Link>
          <Link href="?" className="btn-outline">
            {t("Today")}</Link>
        </div>
      </div>
      <DayCalendarComponent date={day} masters={masters.filter((m) => m.active)} items={items} />
    </div>
  );
};

export default AdminCalendarModule;
