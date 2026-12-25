import type { FC } from "react";
import type { IAppointmentView } from "@/entities/appointment";
import { isAwayOn, type TimeOffRow } from "@/entities/master";
import { TIME_OFF_LABELS } from "@/shared/constants/time-off.constants";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { formatTime } from "@/shared/utils/format.util";
import { cn } from "@/shared/utils/cn.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";
import { START_MIN, END_MIN, HOUR_PX, TONES } from "@/modules/admin-calendar/elements/day-calendar/day-calendar.constants";

// interface
interface IProps {
  date: Date;
  masters: { id: string; name: string; schedule: { weekday: number; startMin: number; endMin: number }[]; timeOff: TimeOffRow[] }[];
  items: IAppointmentView[];
}

const px = (minutes: number) => ((minutes - START_MIN) / 60) * HOUR_PX;
const hours = Array.from({ length: (END_MIN - START_MIN) / 60 }, (_, i) => START_MIN / 60 + i);

function minutesOfDay(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

// component
const DayCalendarComponent: FC<Readonly<IProps>> = async (props) => {
  const { date, masters, items } = props;
  const locale = await getLocale();
  const t = await getT();
  const height = px(END_MIN);

  // return
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span className="size-4 rounded border border-border bg-surface" /> {t("Working hours, bookings allowed")}</span>
        <span className="flex items-center gap-2">
          <span className="size-4 rounded bg-muted/20" /> {t("The master is off (outside the shift or a day off)")}</span>
        <span className="flex items-center gap-2">
          <span className="size-4 rounded border-l-4 border-brand bg-brand/10" /> {t("Client booking")}</span>
      </div>
      <Card className="overflow-x-auto p-0" role="region" tabIndex={0} aria-label={t("Calendar")}>
        <div className="flex" style={{ minWidth: 80 + masters.length * 180 }}>
          <div className="w-14 shrink-0 border-r border-border">
            <div className="h-10 border-b border-border" />
            <div className="relative" style={{ height }}>
              {hours.map((hour) => (
                <span
                  key={hour}
                  className="absolute right-2 -translate-y-1/2 text-xs text-muted"
                  style={{ top: px(hour * 60) }}
                >
                  {String(hour).padStart(2, "0")}:00
                </span>
              ))}
            </div>
          </div>
          {masters.map((master) => {
            const away = isAwayOn(master.timeOff, master.id, todayIso(date));
            const shift = away ? undefined : master.schedule.find((row) => row.weekday === date.getDay());
            const mine = items.filter((item) => item.masterId === master.id);

            return (
              <div key={master.id} className="min-w-0 flex-1 border-r border-border last:border-r-0">
                <div className="flex h-10 items-center justify-center border-b border-border text-sm font-medium">
                  {t(master.name)}
                </div>
                <div className="relative" style={{ height }}>
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="absolute inset-x-0 border-t border-border/60"
                      style={{ top: px(hour * 60) }}
                    />
                  ))}
                  {!shift && (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted/20 text-sm text-muted">
                      {t(away ? TIME_OFF_LABELS[away.reason] : "Day off")}</div>
                  )}
                  {shift && (
                    <>
                      <div className="absolute inset-x-0 top-0 bg-muted/20" style={{ height: px(shift.startMin) }} />
                      <div
                        className="absolute inset-x-0 bg-muted/20"
                        style={{ top: px(shift.endMin), height: height - px(shift.endMin) }}
                      />
                    </>
                  )}
                  {mine.map((item) => (
                    <div
                      key={item.id}
                      className={cn("absolute inset-x-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-xs", TONES[item.status])}
                      style={{
                        top: px(minutesOfDay(item.startsAt)),
                        height: Math.max(((item.endsAt.getTime() - item.startsAt.getTime()) / 3_600_000) * HOUR_PX - 2, 24),
                      }}
                    >
                      <p className="truncate font-medium">{t(item.serviceName)}</p>
                      <p className="truncate text-muted">
                        {formatTime(item.startsAt, LOCALE_TAGS[locale])} · {t(item.clientName)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default DayCalendarComponent;
