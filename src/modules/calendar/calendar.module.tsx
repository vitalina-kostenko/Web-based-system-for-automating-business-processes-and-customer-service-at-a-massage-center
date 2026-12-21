import type { FC } from "react";
import { listAppointments, planNextVisit } from "@/entities/appointment";
import { getPreferences } from "@/entities/preference";
import { requireUser } from "@/shared/services/auth/session.service";
import { FREQUENCY_LABELS, type VisitFrequency } from "@/shared/constants/wellness.constants";
import { VisitCalendarComponent } from "@/modules/calendar/elements/visit-calendar";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { month?: string }

function parseMonth(value?: string) {
  const match = value?.match(/^(\d{4})-(\d{2})$/);
  const now = new Date();
  if (!match) return { year: now.getFullYear(), month: now.getMonth() };
  const month = Number(match[2]) - 1;

  return month >= 0 && month < 12 ? { year: Number(match[1]), month } : { year: now.getFullYear(), month: now.getMonth() };
}

// module
const CalendarModule: FC<Readonly<IProps>> = async (props) => {
  const { month } = props;
  const t = await getT();
  const user = await requireUser();
  const [items, preferences] = await Promise.all([listAppointments({ userId: user.id }), getPreferences(user.id)]);
  const { year, month: monthIndex } = parseMonth(month);
  const plan = preferences ? planNextVisit(items, preferences.frequencyDays) : undefined;

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("My calendar")}</PageTitle>
        <p className="text-sm text-muted">
          {preferences
            ? t("Your schedule: {v1}. The dotted line shows when it is worth coming again.", { v1: t(FREQUENCY_LABELS[preferences.frequencyDays as VisitFrequency] ?? `every ${preferences.frequencyDays} d.`).toLowerCase() })
            : t("Take the massage quiz and we will mark in the calendar when it is worth coming again.")}
        </p>
      </div>
      <VisitCalendarComponent
        year={year}
        month={monthIndex}
        appointments={items}
        dueDate={preferences?.reminders === false ? undefined : plan?.dueDate}
        basePath="/dashboard/calendar"
      />
    </div>
  );
};

export default CalendarModule;
