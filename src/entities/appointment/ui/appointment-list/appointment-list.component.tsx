import type { ReactNode, FC } from "react";
import { googleCalendarUrl } from "@/shared/utils/calendar-link.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { PAYMENT_LABELS, type IAppointmentView } from "@/entities/appointment/model/appointment.types";
import StatusBadgeComponent, { } from "@/entities/appointment/ui/status-badge/status-badge.component";
import { Card } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components/empty-state";

// interface
interface IProps {
  items: IAppointmentView[];
  manage?: boolean;
  renderMeta?: (item: IAppointmentView) => ReactNode;
  renderLeading?: (item: IAppointmentView) => ReactNode;
  renderActions?: (item: IAppointmentView) => ReactNode;
  renderFooter?: (item: IAppointmentView) => ReactNode;
}

// utils
function isUpcoming(item: IAppointmentView, now: Date) {
  return item.startsAt > now && (item.status === "pending" || item.status === "confirmed");
}

function paymentNote(item: IAppointmentView) {
  if (item.paymentStatus === "refunded") return "Refunded";
  if (item.paymentStatus === "paid") return item.paymentMethod === "onsite" ? "Paid" : PAYMENT_LABELS[item.paymentMethod];

  return item.paymentMethod === "card" ? "Awaiting payment" : "Pay on site";
}

// component
const AppointmentListComponent: FC<Readonly<IProps>> = async (props) => {
  const { items, manage = false, renderMeta, renderLeading, renderActions, renderFooter } = props;
  const locale = await getLocale();
  const t = await getT();
  const now = new Date();

  if (items.length === 0) {
    // return
    return <EmptyStateComponent align="center">{t("No bookings yet")}</EmptyStateComponent>;
  }

  // return
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <Card as="li" className="space-y-4" key={item.id}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold">{t(item.serviceName)}</span>
                <StatusBadgeComponent status={item.status} />
              </div>
              <p className="text-sm text-muted">
                {formatDateTime(item.startsAt, LOCALE_TAGS[locale])} · {t(item.masterName)}
                {manage && ` · ${item.clientName}`}
              </p>
              {renderMeta?.(item)}
            </div>
            <span className="shrink-0 text-right">
              <span className="block whitespace-nowrap text-base font-semibold">
                {item.paymentMethod === "package" ? t("Package") : formatPrice(item.price)}
              </span>
              <span className="block text-sm text-muted">{t(paymentNote(item))}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-start gap-2 border-t border-border pt-3 text-sm">
            {renderLeading?.(item)}
            {!manage && isUpcoming(item, now) && (
              <a
                href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Master: ${item.masterName}` })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline btn-sm"
                title={t("Add to Google Calendar")}
              >
                {t("Google Calendar")}
              </a>
            )}
            <div className="ml-auto">{renderActions?.(item)}</div>
          </div>
          {renderFooter?.(item)}
        </Card>
      ))}
    </ul>
  );
};

export default AppointmentListComponent;
