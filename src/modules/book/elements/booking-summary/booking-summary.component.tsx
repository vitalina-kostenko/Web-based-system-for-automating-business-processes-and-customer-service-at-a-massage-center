"use client";

import type { ReactNode, FC, Ref } from "react";
import { applyDiscount } from "@/entities/loyalty/client";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { useT, useLocale, LOCALE_TAGS } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  rootRef?: Ref<HTMLElement>;
  discountPercent?: number;
  finalPrice?: number;
  service?: { name: string; durationMin: number; price: number };
  masterName?: string;
  slot: string;
  children: ReactNode;
}

// component
const BookingSummaryComponent: FC<Readonly<IProps>> = (props) => {
  const { rootRef, service, masterName, slot, discountPercent = 0, finalPrice, children } = props;
  const locale = useLocale();
  const t = useT();

  const rows = [
    [t("Service"), service?.name],
    [t("Duration"), service && t("{durationMin} min", { durationMin: service.durationMin })],
    [t("Master"), masterName],
    [t("Time"), slot && formatDateTime(new Date(slot), LOCALE_TAGS[locale])],
    [t("Loyalty discount"), `${discountPercent}%`],
  ];

  // return
  return (
    <Card as="section" ref={rootRef} className="scroll-mt-20 space-y-4 lg:sticky lg:top-20">
      <h2 className="font-semibold">{t("Your booking")}</h2>
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted">{t(label)}</dt>
            <dd className="text-right font-medium">{t(value || "Not selected")}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-muted">{t("Total")}</span>
        <span className="text-xl font-semibold">{service ? formatPrice(finalPrice ?? applyDiscount(service.price, discountPercent)) : formatPrice(0)}</span>
      </div>
      {children}
    </Card>
  );
};

export default BookingSummaryComponent;
