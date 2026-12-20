import Link from "next/link";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
export type AppointmentTab = "upcoming" | "past" | "cancelled";

const TABS: { id: AppointmentTab; label: string }[] = [
  { id: "upcoming", label: "Майбутні" },
  { id: "past", label: "Минулі" },
  { id: "cancelled", label: "Скасовані" },
];

// interface
interface IProps { active: AppointmentTab; basePath: string }

// component
async function AppointmentTabsComponent({ active, basePath }: IProps) {
  const t = await getT();
  // return
  return (
    <div className="inline-flex gap-1 rounded-xl border border-border bg-surface p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          href={`${basePath}?tab=${tab.id}`}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            active === tab.id ? "bg-brand text-white dark:text-bg" : "text-muted hover:text-fg",
          )}
        >
          {t(tab.label)}
        </Link>
      ))}
    </div>
  );
}

export default AppointmentTabsComponent;
