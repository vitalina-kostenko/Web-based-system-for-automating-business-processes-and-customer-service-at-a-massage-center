import Link from "next/link";
import { roleLabels } from "@/shared/constants/roles.constants";
import type { SessionUser } from "@/shared/services/auth/session.service";
import { initials } from "@/shared/utils/format.util";
import { Logo } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { SidebarNav } from "./sidebar-nav.component";

// interface
type SidebarProps = {
  user: SessionUser;
  variant: "side" | "bottom";
};

// component
export async function Sidebar({ user, variant }: SidebarProps) {
  const t = await getT();

  if (variant === "bottom") {
    // return
    return (
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 p-1.5 backdrop-blur md:hidden">
        <SidebarNav role={user.role} variant="bottom" />
      </div>
    );
  }

  // return
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-surface p-4 md:flex">
      <Link href="/dashboard" aria-label={t("До дашборду")} className="px-2 pt-1">
        <Logo />
      </Link>
      <div className="flex-1 overflow-y-auto">
        <SidebarNav role={user.role} variant="side" />
      </div>
      <Link href="/dashboard/profile" className="flex items-center gap-3 rounded-xl border border-border p-2.5 transition-colors hover:bg-soft">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white dark:text-bg">
          {initials(user.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted">{t(roleLabels[user.role])}</span>
        </span>
      </Link>
    </aside>
  );
}
