import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { monthWeeks, StatusBadgeComponent, toDateKey, type IAppointmentView } from "@/entities/appointment";
import { googleCalendarUrl } from "@/entities/telegram/client";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatTime } from "@/shared/utils/format.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components";

// interface
interface IProps {
  year: number;
  month: number;
  appointments: IAppointmentView[];
  dueDate?: Date;
  basePath: string;
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

const DOT_BY_STATUS = {
  pending: "bg-warn",
  confirmed: "bg-brand",
  completed: "bg-muted",
  cancelled: "bg-danger/60",
  no_show: "bg-danger",
};

const PILL_BY_STATUS = {
  pending: "bg-warn/15 text-warn",
  confirmed: "bg-brand/10 text-brand",
  completed: "bg-soft text-muted",
  cancelled: "bg-danger/10 text-danger",
  no_show: "bg-danger/10 text-danger",
};

function monthParam(year: number, month: number) {
  const date = new Date(year, month, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// component
async function VisitCalendarComponent({ year, month, appointments, dueDate, basePath }: IProps) {
  const t = await getT();
  const locale = await getLocale();
  const weeks = monthWeeks(year, month);
  const todayKey = toDateKey(new Date());
  const dueKey = dueDate ? toDateKey(dueDate) : undefined;
  const byDay = new Map<string, IAppointmentView[]>();
  for (const item of appointments) {
    const key = toDateKey(item.startsAt);
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }
  const inMonth = appointments
    .filter((item) => item.startsAt.getFullYear() === year && item.startsAt.getMonth() === month)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const title = new Date(year, month, 1).toLocaleDateString(LOCALE_TAGS[locale], { month: "long", year: "numeric" });

  // return
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Card as="section" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold capitalize">{t(title)}</h2>
          <div className="flex gap-1">
            <Link href={`${basePath}?month=${monthParam(year, month - 1)}`} className="btn-ghost px-2" aria-label={t("Попередній місяць")}>
              <ChevronLeft className="size-4" />
            </Link>
            <Link href={basePath} className="btn-ghost">
              {t("Сьогодні")}</Link>
            <Link href={`${basePath}?month=${monthParam(year, month + 1)}`} className="btn-ghost px-2" aria-label={t("Наступний місяць")}>
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="grid grid-cols-7 border-b border-border bg-soft text-center text-sm font-medium text-muted">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-2">
                {t(day)}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {weeks.flat().map(({ date, inMonth: current }, index) => {
              const key = toDateKey(date);
              const items = byDay.get(key) ?? [];
              const isDue = key === dueKey;
              const isToday = key === todayKey;
              const cell = (
                <>
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full text-sm",
                      isToday ? "bg-brand font-semibold text-white dark:text-bg" : current ? "text-fg" : "text-muted",
                    )}
                  >
                    {date.getDate()}
                  </span>
                  <span className="flex w-full flex-col gap-0.5">
                    {items.slice(0, 2).map((item) => (
                      <span key={item.id} className={cn("flex items-center gap-1 truncate rounded-md px-1 text-xs", PILL_BY_STATUS[item.status])}>
                        <span className={cn("size-1.5 shrink-0 rounded-full", DOT_BY_STATUS[item.status])} />
                        <span className="hidden truncate sm:block">{formatTime(item.startsAt, LOCALE_TAGS[locale])}</span>
                      </span>
                    ))}
                    {items.length > 2 && <span className="px-1 text-xs text-muted">+{items.length - 2}</span>}
                  </span>
                  {isDue && <span className="text-xs font-medium text-brand">{t("радимо")}</span>}
                </>
              );
              const className = cn(
                "flex min-h-16 flex-col items-center gap-1 border-border p-1 sm:min-h-24 sm:items-start sm:p-1.5",
                index % 7 !== 6 && "border-r",
                index < weeks.length * 7 - 7 && "border-b",
                !current && "bg-soft/50",
                isDue && "bg-brand/10",
              );
              return isDue ? (
                <Link key={key} href={`/dashboard/book?date=${key}`} className={cn(className, "hover:bg-brand/20")} title={t("Рекомендована дата: записатись")}>
                  {cell}
                </Link>
              ) : (
                <div key={key} className={className}>
                  {cell}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" /> {t("Підтверджено")}</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warn" /> {t("Очікує")}</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted" /> {t("Завершено")}</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-brand/20" /> {t("Рекомендовано записатись")}</span>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">{t("Візити цього місяця")}</h2>
        {dueDate && dueKey && dueKey.startsWith(monthParam(year, month)) && (
          <Card as={Link} className="flex items-center gap-3 border-dashed border-brand hover:bg-soft" href={`/dashboard/book?date=${dueKey}`}>
            <CalendarPlus className="size-5 text-brand" />
            <span className="flex-1">
              <span className="block font-medium">{t("Наступний сеанс за вашим графіком")}</span>
              <span className="block text-sm text-muted">
                {dueDate.toLocaleDateString(LOCALE_TAGS[locale], { weekday: "long", day: "numeric", month: "long" })}
              </span>
            </span>
          </Card>
        )}
        {inMonth.length === 0 && <EmptyStateComponent>{t("Цього місяця записів немає.")}</EmptyStateComponent>}
        {inMonth.map((item) => (
          <Card className="space-y-3" key={item.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-base font-semibold">{t(item.serviceName)}</p>
              <StatusBadgeComponent status={item.status} />
            </div>
            <p className="text-sm text-muted">
              {formatDateTime(item.startsAt, LOCALE_TAGS[locale])} · {t(item.masterName)}
            </p>
            {item.startsAt > new Date() && (item.status === "pending" || item.status === "confirmed") && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <a
                  href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Майстер: ${item.masterName}` })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline btn-sm"
                >
                  {t("Google Календар")}</a>
                <a href={`/api/appointments/${item.id}/ics`} className="btn-outline btn-sm" title={t("Файл для Apple/Outlook (.ics)")}>
                  <Download className="size-4" /> .ics
                </a>
              </div>
            )}
          </Card>
        ))}
      </section>
    </div>
  );
}

export default VisitCalendarComponent;
