import type { FC } from "react";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  data: { label: string; value: number }[];
}

// component
const RevenueChartComponent: FC<Readonly<IProps>> = async (props) => {
  const { data } = props;
  const t = await getT();
  const max = Math.max(...data.map((d) => d.value), 1);

  // return
  return (
    <Card className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">{t("Revenue, 7 days")}</h2>
        <span className="text-sm text-muted">{formatPrice(data.reduce((sum, d) => sum + d.value, 0))}</span>
      </div>
      <div className="flex h-40 items-end gap-2">
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={formatPrice(d.value)}>
            <div
              className="w-full rounded-t-lg bg-brand/70 transition-colors hover:bg-brand"
              style={{ height: `${Math.max((d.value / max) * 100, 3)}%` }}
            />
            <span className="text-[11px] text-muted">{t(d.label)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default RevenueChartComponent;
