import type { FC } from "react";
import Link from "next/link";
import { CalendarPlus, Clock } from "lucide-react";
import { StatusBadgeComponent } from "@/entities/appointment/ui/status-badge";
import { type IAppointmentView } from "@/entities/appointment";
import { formatDateTime } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps { appointment?: IAppointmentView }

// component
const NextVisitComponent: FC<Readonly<IProps>> = async (props) => {
  const { appointment } = props;
  const locale = await getLocale();
  const t = await getT();

  // return
  return (
    <Card as="section" className="flex flex-col gap-4 bg-soft sm:flex-row sm:items-center sm:justify-between">
      {appointment ? (
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Clock className="size-4" /> {t("Nearest visit")}</p>
          <p className="text-xl font-semibold">{t(appointment.serviceName)}</p>
          <p className="flex items-center gap-2 text-sm">
            {formatDateTime(appointment.startsAt, LOCALE_TAGS[locale])} · {t(appointment.masterName)}
            <StatusBadgeComponent status={appointment.status} />
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xl font-semibold">{t("No visits scheduled")}</p>
          <p className="text-sm text-muted">{t("Choose a service and a convenient time to relax.")}</p>
        </div>
      )}
      <Link href="/dashboard/book" className="btn-primary">
        <CalendarPlus className="size-4" /> {t("Book now")}</Link>
    </Card>
  );
};

export default NextVisitComponent;
