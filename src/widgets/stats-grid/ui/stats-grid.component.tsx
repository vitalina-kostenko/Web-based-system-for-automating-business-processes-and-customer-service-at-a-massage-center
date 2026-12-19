import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";

// interface
type Stat = { label: string; value: string | number; icon: LucideIcon; hint?: string; accent?: boolean };

// component
export function StatsGrid({ stats }: { stats: Stat[] }) {
  // return
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, hint, accent }) => (
        <div
          key={label}
          className={cn("card flex flex-col gap-3 p-4", accent && "border-brand/30 bg-gradient-to-br from-soft to-surface")}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">{label}</span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-soft text-brand">
              <Icon className="size-4" />
            </span>
          </div>
          <span className="text-2xl font-semibold tracking-tight">{value}</span>
          {hint && <span className="text-xs text-muted">{hint}</span>}
        </div>
      ))}
    </div>
  );
}
