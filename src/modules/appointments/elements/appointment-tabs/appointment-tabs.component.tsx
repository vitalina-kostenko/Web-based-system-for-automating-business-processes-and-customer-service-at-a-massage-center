import type { FC } from "react";
import Link from "next/link";
import { cn } from "@/shared/utils/cn.util";
import { hrefWith, type Filters } from "@/shared/utils/filters.util";
import { getT } from "@/shared/i18n/get-t.server";
import { TABS, type AppointmentTab } from "@/modules/appointments/elements/appointment-tabs/appointment-tabs.constants";

// interface
interface IProps { active: AppointmentTab; basePath: string; filters?: Filters }

// component
const AppointmentTabsComponent: FC<Readonly<IProps>> = async (props) => {
  const { active, basePath, filters = {} } = props;
  const t = await getT();

  // return
  return (
    <div className="inline-flex gap-1 rounded-xl border border-border bg-surface p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          href={hrefWith(basePath, filters, { tab: tab.id, status: undefined, show: undefined })}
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
};

export default AppointmentTabsComponent;
