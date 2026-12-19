import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { formatLongDate } from "@/shared/utils/format.util";

// interface
type DashboardHeaderProps = {
  name: string;
  subtitle: string;
  actions?: { href: string; label: string; icon: LucideIcon; primary?: boolean }[];
};

function greeting(hour: number) {
  if (hour < 5) return "Доброї ночі";
  if (hour < 12) return "Доброго ранку";
  if (hour < 18) return "Доброго дня";
  return "Доброго вечора";
}

// component
export function DashboardHeader({ name, subtitle, actions = [] }: DashboardHeaderProps) {
  const now = new Date();
  const firstName = name.split(/\s+/)[0] || name;
  // return
  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <p className="text-sm capitalize text-muted">{formatLongDate(now)}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting(now.getHours())}, {firstName}
        </h1>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map(({ href, label, icon: Icon, primary }) => (
            <Link key={href} href={href} className={primary ? "btn-primary" : "btn-outline"}>
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
