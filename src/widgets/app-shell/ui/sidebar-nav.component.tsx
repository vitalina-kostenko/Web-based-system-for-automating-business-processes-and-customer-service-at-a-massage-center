"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/shared/constants/roles.constants";
import { cn } from "@/shared/utils/cn.util";
import { navFor, navGroupLabels, type NavItem } from "../model/nav.config";

// interface
type SidebarNavProps = {
  role: Role;
  variant: "side" | "bottom";
};

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

// component
export function SidebarNav({ role, variant }: SidebarNavProps) {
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
              isActive(pathname, href) ? "bg-soft text-brand" : "text-muted hover:bg-soft hover:text-fg",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    );
  }

  const groups = (Object.keys(navGroupLabels) as NavItem["group"][])
    .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
    .filter(({ items: groupItems }) => groupItems.length > 0);

  // return
  return (
    <nav className="flex flex-col gap-5">
      {groups.map(({ group, items: groupItems }) => (
        <div key={group} className="flex flex-col gap-1">
          {groups.length > 1 && (
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted">{navGroupLabels[group]}</p>
          )}
          {groupItems.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-soft text-brand" : "text-muted hover:bg-soft hover:text-fg",
                )}
              >
                {active && <span className="absolute inset-y-2 left-0 w-1 rounded-full bg-brand" />}
                <Icon className="size-[18px]" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
