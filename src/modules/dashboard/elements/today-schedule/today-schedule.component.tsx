import type { FC } from "react";
import Link from "next/link";
import { CalendarX2 } from "lucide-react";
import { StatusBadgeComponent } from "@/entities/appointment/ui/status-badge";
import { type IAppointmentView } from "@/entities/appointment";
import { formatTime } from "@/shared/utils/format.util";
import { cn } from "@/shared/utils/cn.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  title?: string;
  items: IAppointmentView[];
  showMaster?: boolean;
  moreHref?: string;
}

// component
const TodayScheduleComponent: FC<Readonly<IProps>> = async (props) => {
  const { title = "Schedule for today", items, showMaster = false, moreHref } = props;
  const locale = await getLocale();
  const t = await getT();
  const now = new Date();

  // return
  return (
    <Card as="section" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{t(title)}</h2>
        {moreHref && (
          <Link href={moreHref} className="text-sm font-medium text-brand">
            {t("All")}</Link>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted">
          <CalendarX2 className="size-8 text-border" />
          {t("No bookings today")}</div>
      ) : (
        <ol className="relative space-y-3 before:absolute before:inset-y-2 before:left-[52px] before:w-px before:bg-border">
          {items.map((item) => {
            const isNow = item.startsAt <= now && item.endsAt > now;
            const isDone = item.endsAt <= now || item.status === "completed";

            return (
              <li key={item.id} className="relative flex items-start gap-4">
                <span className={cn("w-11 shrink-0 pt-0.5 text-right text-sm font-medium tabular-nums", isDone && "text-muted")}>
                  {formatTime(item.startsAt, LOCALE_TAGS[locale])}
                </span>
                <span
                  className={cn(
                    "relative z-[1] mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-surface",
                    isNow ? "bg-brand" : isDone ? "bg-border" : "bg-brand/40",
                  )}
                />
                <div className={cn("min-w-0 flex-1 rounded-xl border border-border px-3 py-2", isNow && "border-brand/40 bg-soft")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{t(item.clientName)}</span>
                    <StatusBadgeComponent status={item.status} />
                  </div>
                  <p className="truncate text-xs text-muted">
                    {t(item.serviceName)} {t("· until")}{" "}{formatTime(item.endsAt, LOCALE_TAGS[locale])}
                    {showMaster && ` · ${t(item.masterName)}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
};

export default TodayScheduleComponent;
