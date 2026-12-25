import type { FC } from "react";
import Link from "next/link";
import { ROLE_LABELS } from "@/shared/constants/roles.constants";
import type { ISessionUser } from "@/shared/services/auth/session.service";
import { initials } from "@/shared/utils/format.util";
import { Logo } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import SidebarNavComponent from "@/widgets/sidebar/ui/sidebar-nav/sidebar-nav.component";

// interface
interface IProps {
  user: ISessionUser;
  variant: "side" | "bottom";
  unread: number;
}

// component
const SidebarComponent: FC<Readonly<IProps>> = async (props) => {
  const { user, variant, unread } = props;
  const t = await getT();

  if (variant === "bottom") {
    // return
    return (
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 p-1.5 backdrop-blur md:hidden">
        <SidebarNavComponent role={user.role} variant="bottom" unread={unread} />
      </div>
    );
  }

  // return
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-surface p-4 md:flex">
      <Link href="/dashboard" aria-label={t("To the dashboard")} className="px-2 pt-1">
        <Logo />
      </Link>
      <div className="flex-1 overflow-y-auto">
        <SidebarNavComponent role={user.role} variant="side" unread={unread} />
      </div>
      <Link href="/dashboard/profile" className="flex items-center gap-3 rounded-xl border border-border p-2.5 transition-colors hover:bg-soft">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white dark:text-bg">
          {initials(user.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted">{t(ROLE_LABELS[user.role])}</span>
        </span>
      </Link>
    </aside>
  );
};

export default SidebarComponent;
