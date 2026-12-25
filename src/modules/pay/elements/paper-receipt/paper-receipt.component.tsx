import type { FC, ReactNode } from "react";
import { TEETH } from "@/modules/pay/elements/paper-receipt/paper-receipt.constants";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IRow { label: string; value: string }

interface IStamp { text: string; good: boolean }

interface IProps {
  heading: string;
  rows: IRow[];
  totalLabel: string;
  total: string;
  stamp?: IStamp;
  children?: ReactNode;
}

// component
const PaperReceiptComponent: FC<Readonly<IProps>> = (props) => {
  const { heading, rows, totalLabel, total, stamp, children } = props;

  // return
  return (
    <section className="receipt relative">
      <div className="relative rounded-t-lg bg-surface px-6 pt-7 pb-6">
        <p className="text-lg font-semibold">{heading}</p>

        <dl className="mt-5 space-y-2.5 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex items-baseline gap-2">
              <dt className="text-muted">{row.label}</dt>
              <span className="min-w-4 flex-1 border-b border-dotted border-muted/50" aria-hidden />
              <dd className="max-w-[60%] text-right font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex items-end justify-between gap-3 border-t-2 border-dashed border-border pt-4">
          <span className="text-sm text-muted">{totalLabel}</span>
          <span className="font-display text-4xl font-semibold whitespace-nowrap tabular-nums">{total}</span>
        </div>

        {stamp && (
          <p
            role="status"
            className={cn(
              "stamp mx-auto mt-6 w-fit rounded-xl border-4 px-5 py-2 text-xl font-bold",
              stamp.good ? "border-brand text-brand" : "border-danger text-danger",
            )}
          >
            {stamp.text}
          </p>
        )}

        {children && <div className="mt-6 space-y-2">{children}</div>}
      </div>

      <svg viewBox="0 0 240 8" preserveAspectRatio="none" className="block h-2.5 w-full fill-surface" aria-hidden>
        <path d={`M0 0 ${TEETH} Z`} />
      </svg>
    </section>
  );
};

export default PaperReceiptComponent;
