"use client";

import type { FC } from "react";
import { useT } from "@/shared/i18n";
import { formatPrice } from "@/shared/utils/format.util";

// interface
interface IProps { title: string; amount: number }

// component
const PaymentSummaryComponent: FC<Readonly<IProps>> = (props) => {
  const { title, amount } = props;
  const t = useT();

  // return
  return (
    <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
      <p className="text-sm text-muted">{t(title)}</p>
      <p className="font-display text-3xl font-semibold whitespace-nowrap">{formatPrice(amount)}</p>
    </div>
  );
};

export default PaymentSummaryComponent;
