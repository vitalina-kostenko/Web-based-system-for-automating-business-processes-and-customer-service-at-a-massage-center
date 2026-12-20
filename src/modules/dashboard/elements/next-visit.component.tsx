import Link from "next/link";
import { CalendarPlus, Clock } from "lucide-react";
import { StatusBadge, type AppointmentView } from "@/entities/appointment";
import { formatDateTime } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
type NextVisitProps = { appointment?: AppointmentView };

// component
export async function NextVisit({ appointment }: NextVisitProps) {
  const locale = await getLocale();
  const t = await getT();
  // return
  return (
    <Card as="section" className="flex flex-col gap-4 bg-soft sm:flex-row sm:items-center sm:justify-between">
      {appointment ? (
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Clock className="size-4" /> {t("Найближчий візит")}</p>
          <p className="text-xl font-semibold">{t(appointment.serviceName)}</p>
          <p className="flex items-center gap-2 text-sm">
            {formatDateTime(appointment.startsAt, localeTags[locale])} · {t(appointment.masterName)}
            <StatusBadge status={appointment.status} />
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xl font-semibold">{t("Запланованих візитів немає")}</p>
          <p className="text-sm text-muted">{t("Оберіть послугу та зручний час для відпочинку.")}</p>
        </div>
      )}
      <Link href="/dashboard/book" className="btn-primary">
        <CalendarPlus className="size-4" /> {t("Записатись")}</Link>
    </Card>
  );
}
