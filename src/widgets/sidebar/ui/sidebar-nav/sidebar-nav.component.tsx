"use client";

import type { FC } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/shared/constants/roles.constants";
import { cn } from "@/shared/utils/cn.util";
import { MESSAGES_PATH, navFor, NAV_GROUP_LABELS, type INavItem } from "@/widgets/sidebar/model/nav.config";
import { useT } from "@/shared/i18n";
import { CountBadge } from "@/shared/ui";

// interface
interface IProps {
  role: Role;
  variant: "side" | "bottom";
  unread: number;
}

function isActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

// component
const SidebarNavComponent: FC<Readonly<IProps>> = (props) => {
  const { role, variant, unread } = props;
  const t = useT();
  const pathname = usePathname();
  const items = navFor(role);

  if (variant === "bottom") {
    // return
    return (
      <nav className="flex gap-1 overflow-x-auto">
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex min-w-16 shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors",
              isActive(pathname, href)
                ? "bg-soft text-brand"
                : "text-muted hover:bg-soft hover:text-fg",
            )}
          >
            <span className="relative">
              <Icon className="size-5" />
              {href === MESSAGES_PATH && unread > 0 && <CountBadge count={unread} className="absolute -top-1.5 -right-2.5" />}
            </span>

            {t(label)}
          </Link>
        ))}
      </nav>
    );
  }

  const groups = (Object.keys(NAV_GROUP_LABELS) as INavItem["group"][])
    .map((group) => ({
      group,
      items: items.filter((item) => item.group === group),
    }))
    .filter(({ items: groupItems }) => groupItems.length > 0);

  // return
  return (
    <nav className="flex flex-col gap-6">
      {groups.map(({ group, items: groupItems }) => (
        <div key={group}>
          {groups.length > 1 && (
            <p className="mb-2 pl-7 text-[11px] font-medium uppercase tracking-wider text-muted">
              {t(NAV_GROUP_LABELS[group])}
            </p>
          )}
          <ol className="relative ml-[11px] space-y-1 border-l-[1.5px] border-border">
            {groupItems.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);

              return (
                <li key={href} className="relative">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -left-[7px] top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-surface transition-all",
                      active
                        ? "bg-warn ring-4 ring-warn/25"
                        : "bg-border group-hover:bg-brand",
                    )}
                  />
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group ml-5 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-soft font-medium text-brand"
                        : "text-muted hover:bg-soft hover:text-fg",
                    )}
                  >
                    <Icon className="size-[17px]" />
                    {t(label)}
                    {href === MESSAGES_PATH && unread > 0 && <CountBadge count={unread} className="ml-auto" />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );
};

export default SidebarNavComponent;
