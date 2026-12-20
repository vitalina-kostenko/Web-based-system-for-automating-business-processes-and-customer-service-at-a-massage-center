import type { ReactNode } from "react";
import { googleCalendarUrl } from "@/shared/utils/calendar-link.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { paymentLabels, type AppointmentView } from "../model/appointment.types";
import { StatusBadge } from "./status-badge.component";
import { Card } from "@/shared/ui";
import { EmptyState } from "@/shared/components";

// interface
type AppointmentListProps = {
  items: AppointmentView[];
  manage?: boolean;
  renderMeta?: (item: AppointmentView) => ReactNode;
  renderLeading?: (item: AppointmentView) => ReactNode;
  renderActions?: (item: AppointmentView) => ReactNode;
  renderFooter?: (item: AppointmentView) => ReactNode;
};

// utils
function isUpcoming(item: AppointmentView, now: Date) {
  return item.startsAt > now && (item.status === "pending" || item.status === "confirmed");
}

function paymentNote(item: AppointmentView) {
  if (item.paymentStatus === "refunded") return "Повернено";
  if (item.paymentStatus === "paid") return item.paymentMethod === "onsite" ? "Оплачено" : paymentLabels[item.paymentMethod];
  return item.paymentMethod === "card" ? "Очікує оплати" : "Оплата на місці";
}

// component
export async function AppointmentList({ items, manage = false, renderMeta, renderLeading, renderActions, renderFooter }: AppointmentListProps) {
  const locale = await getLocale();
  const t = await getT();
  const now = new Date();
  if (items.length === 0) {
    // return
    return <EmptyState align="center">{t("Записів поки немає")}</EmptyState>;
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
                <StatusBadge status={item.status} />
              </div>
              <p className="text-sm text-muted">
                {formatDateTime(item.startsAt, localeTags[locale])} · {t(item.masterName)}
                {manage && ` · ${item.clientName}`}
              </p>
              {renderMeta?.(item)}
            </div>
            <span className="shrink-0 text-right">
              <span className="block whitespace-nowrap text-base font-semibold">
                {item.paymentMethod === "package" ? t("Пакет") : formatPrice(item.price)}
              </span>
              <span className="block text-sm text-muted">{t(paymentNote(item))}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-start gap-2 border-t border-border pt-3 text-sm">
            {renderLeading?.(item)}
            {!manage && isUpcoming(item, now) && (
              <a
                href={googleCalendarUrl({ title: `${item.serviceName} · Calma`, startsAt: item.startsAt, endsAt: item.endsAt, details: `Майстер: ${item.masterName}` })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline btn-sm"
                title={t("Додати в Google Календар")}
              >
                {t("Google Календар")}
              </a>
            )}
            <div className="ml-auto">{renderActions?.(item)}</div>
          </div>
          {renderFooter?.(item)}
        </Card>
      ))}
    </ul>
  );
}
