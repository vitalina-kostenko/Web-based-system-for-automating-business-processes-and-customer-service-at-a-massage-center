import type { FC } from "react";
import type { LucideIcon } from "lucide-react";
import { InfoTip, Card } from "@/shared/ui";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
export interface IStat { label: string; value: string | number; icon: LucideIcon; hint?: string; info?: string; accent?: boolean }

// interface
interface IProps { stats: IStat[] }

// component
const StatsGridComponent: FC<Readonly<IProps>> = async (props) => {
  const { stats } = props;
  const t = await getT();

  // return
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, hint, info, accent }) => (
        <Card className={cn("flex flex-col gap-3 p-4", accent && "border-brand/40 bg-soft")} key={label}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm text-muted">
              {t(label)}
              {info && <InfoTip text={t(info)} />}
            </span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-soft text-brand">
              <Icon className="size-4" />
            </span>
          </div>
          <span className="text-2xl font-semibold tracking-tight">{value}</span>
          {hint && <span className="text-xs text-muted">{t(hint)}</span>}
        </Card>
      ))}
    </div>
  );
};

export default StatsGridComponent;
