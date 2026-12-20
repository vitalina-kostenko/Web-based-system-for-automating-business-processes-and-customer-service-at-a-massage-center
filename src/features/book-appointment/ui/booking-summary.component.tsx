"use client";

import type { ReactNode } from "react";
import { applyDiscount } from "@/entities/loyalty/client";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { useT, useLocale, LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  discountPercent?: number;
  finalPrice?: number;
  service?: { name: string; durationMin: number; price: number };
  masterName?: string;
  slot: string;
  children: ReactNode;
}

// component
function BookingSummaryComponent({ service, masterName, slot, discountPercent = 0, finalPrice, children }: IProps) {
  const locale = useLocale();
  const t = useT();
  const rows = [
    [t("Послуга"), service?.name],
    [t("Тривалість"), service && t("{durationMin} хв", { durationMin: service.durationMin })],
    [t("Майстер"), masterName],
    [t("Час"), slot && formatDateTime(new Date(slot), LOCALE_TAGS[locale])],
    [t("Знижка лояльності"), `${discountPercent}%`],
  ];
  // return
  return (
    <Card as="aside" className="space-y-4 lg:sticky lg:top-20">
      <h2 className="font-semibold">{t("Ваш запис")}</h2>
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted">{t(label)}</dt>
            <dd className="text-right font-medium">{t(value || "Не обрано")}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-muted">{t("До сплати")}</span>
        <span className="text-xl font-semibold">{service ? formatPrice(finalPrice ?? applyDiscount(service.price, discountPercent)) : formatPrice(0)}</span>
      </div>
      {children}
    </Card>
  );
}

export default BookingSummaryComponent;
