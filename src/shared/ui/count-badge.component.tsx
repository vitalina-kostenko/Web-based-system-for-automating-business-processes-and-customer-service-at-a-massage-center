import { cn } from "@/shared/utils/cn.util";

// interface
type CountBadgeProps = { count: number; className?: string };

// component
export function CountBadge({ count, className }: CountBadgeProps) {
  // return
  return (
    <span className={cn("flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] leading-none font-semibold text-white tabular-nums", className)}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
