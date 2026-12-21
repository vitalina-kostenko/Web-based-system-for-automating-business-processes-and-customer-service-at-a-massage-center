import type { FC } from "react";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

interface IProps {
  title: string;
  rows: { label: string; value: number; caption: string }[];
}

// component
const AnalyticsBarsComponent: FC<Readonly<IProps>> = async (props) => {
  const { title, rows } = props;
  const t = await getT();
  const max = Math.max(...rows.map((row) => row.value), 1);

  // return
  return (
    <Card as="section" className="space-y-4">
      <h2 className="font-semibold">{t(title)}</h2>
      {rows.length === 0 && <p className="text-sm text-muted">{t("Not enough data")}</p>}
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.label} className="space-y-1.5">
            <div className="flex justify-between gap-3 text-sm">
              <span className="truncate">{t(row.label)}</span>
              <span className="text-muted">{t(row.caption)}</span>
            </div>
            <div className="h-2 rounded-full bg-soft">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${(row.value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default AnalyticsBarsComponent;
