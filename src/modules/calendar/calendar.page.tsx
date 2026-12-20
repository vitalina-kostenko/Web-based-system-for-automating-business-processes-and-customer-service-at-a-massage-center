import { listAppointments, planNextVisit } from "@/entities/appointment";
import { getPreferences } from "@/entities/preference";
import { requireUser } from "@/shared/services/auth/session.service";
import { FREQUENCY_LABELS, type VisitFrequency } from "@/shared/constants/wellness.constants";
import { VisitCalendarComponent } from "@/modules/calendar/elements";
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

// component
async function CalendarPageComponent({ month }: IProps) {
  const t = await getT();
  const user = await requireUser();
  const [items, preferences] = await Promise.all([listAppointments({ userId: user.id }), getPreferences(user.id)]);
  const { year, month: monthIndex } = parseMonth(month);
  const plan = preferences ? planNextVisit(items, preferences.frequencyDays) : undefined;
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Мій календар")}</PageTitle>
        <p className="text-sm text-muted">
          {preferences
            ? t("Ваш графік: {v1}. Пунктиром позначено, коли варто прийти знову.", { v1: t(FREQUENCY_LABELS[preferences.frequencyDays as VisitFrequency] ?? `кожні ${preferences.frequencyDays} дн.`).toLowerCase() })
            : t("Пройдіть підбір масажу, і ми позначимо в календарі, коли варто прийти знову.")}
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
}

export default CalendarPageComponent;
