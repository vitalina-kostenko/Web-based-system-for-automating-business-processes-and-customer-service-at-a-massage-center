import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { monthWeeks, StatusBadge, toDateKey, type AppointmentView } from "@/entities/appointment";
import { googleCalendarUrl } from "@/entities/telegram/client";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime } from "@/shared/utils/format.util";

// interface
type VisitCalendarProps = {
  year: number;
  month: number;
  appointments: AppointmentView[];
  dueDate?: Date;
  basePath: string;
};

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

const dotByStatus = {
  pending: "bg-warn",
  confirmed: "bg-brand",
  completed: "bg-muted",
  cancelled: "bg-danger/60",
  no_show: "bg-danger",
};

function monthParam(year: number, month: number) {
  const date = new Date(year, month, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// component
export function VisitCalendar({ year, month, appointments, dueDate, basePath }: VisitCalendarProps) {
  const weeks = monthWeeks(year, month);
  const todayKey = toDateKey(new Date());
  const dueKey = dueDate ? toDateKey(dueDate) : undefined;
  const byDay = new Map<string, AppointmentView[]>();
  for (const item of appointments) {
    const key = toDateKey(item.startsAt);
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }
  const inMonth = appointments
    .filter((item) => item.startsAt.getFullYear() === year && item.startsAt.getMonth() === month)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const title = new Date(year, month, 1).toLocaleDateString("uk-UA", { month: "long", year: "numeric" });

  // return
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <section className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold capitalize">{title}</h2>
          <div className="flex gap-1">
            <Link href={`${basePath}?month=${monthParam(year, month - 1)}`} className="btn-ghost px-2" aria-label="Попередній місяць">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href={basePath} className="btn-ghost">
              Сьогодні
            </Link>
            <Link href={`${basePath}?month=${monthParam(year, month + 1)}`} className="btn-ghost px-2" aria-label="Наступний місяць">
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted">
          {weekdays.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weeks.flat().map(({ date, inMonth: current }) => {
            const key = toDateKey(date);
            const items = byDay.get(key) ?? [];
            const isDue = key === dueKey;
            const cell = (
              <>
                <span className={cn("text-sm", key === todayKey && "font-semibold text-brand")}>{date.getDate()}</span>
                <span className="flex flex-wrap justify-center gap-1">
                  {items.map((item) => (
                    <span key={item.id} className={cn("size-1.5 rounded-full", dotByStatus[item.status])} />
                  ))}
                </span>
                {isDue && <span className="hidden text-[10px] leading-none text-brand sm:block">радимо</span>}
              </>
            );
            const className = cn(
              "flex aspect-square flex-col items-center justify-start gap-1 rounded-xl p-1 pt-2",
              !current && "opacity-40",
              key === todayKey && "bg-soft",
              isDue && "border-2 border-dashed border-brand",
            );
            return isDue ? (
              <Link key={key} href={`/dashboard/book?date=${key}`} className={cn(className, "hover:bg-brand/10")} title="Рекомендована дата: записатись">
                {cell}
              </Link>
            ) : (
              <div key={key} className={className}>
                {cell}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" /> Підтверджено</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warn" /> Очікує</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted" /> Завершено</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded border-2 border-dashed border-brand" /> Рекомендовано записатись</span>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Візити цього місяця</h2>
        {dueDate && dueKey && dueKey.startsWith(monthParam(year, month)) && (
          <Link href={`/dashboard/book?date=${dueKey}`} className="card flex items-center gap-3 border-dashed border-brand hover:bg-soft">
            <CalendarPlus className="size-5 text-brand" />
            <span className="flex-1">
              <span className="block font-medium">Наступний сеанс за вашим графіком</span>
              <span className="block text-sm text-muted">
                {dueDate.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })}
              </span>
            </span>
          </Link>
        )}
        {inMonth.length === 0 && <p className="card text-sm text-muted">Цього місяця записів немає.</p>}
        {inMonth.map((item) => (
          <div key={item.id} className="card flex items-center gap-3">
            <div className="flex-1 space-y-1">
              <p className="font-medium">{item.serviceName}</p>
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                {formatDateTime(item.startsAt)} · {item.masterName} <StatusBadge status={item.status} />
              </p>
            </div>
            {item.startsAt > new Date() && item.status !== "cancelled" && (
              <>
                <a
                  href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Майстер: ${item.masterName}` })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost px-2 text-xs"
                  title="Додати в Google Календар"
                >
                  Google Календар
                </a>
                <a href={`/api/appointments/${item.id}/ics`} className="btn-ghost px-2" title="Файл для Apple/Outlook (.ics)">
                  <Download className="size-4" />
                </a>
              </>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
