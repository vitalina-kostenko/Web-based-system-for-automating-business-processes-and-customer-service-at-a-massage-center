import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  LayoutDashboard,
  LayoutGrid,
  FileSpreadsheet,
  Flame,
  Gift,
  MessagesSquare,
  ScrollText,
  Package,
  Wallet,
  Wand2,
  Sparkles,
  ShoppingBag,
  Store,
  BellRing,
  Ticket,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/shared/constants/roles.constants";

// interface
export interface INavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  group: "main" | "work" | "manage";
}

export const MESSAGES_PATH = "/dashboard/messages";

export const NAV_GROUP_LABELS: Record<INavItem["group"], string> = {
  main: "Main",
  work: "Work",
  manage: "Centre management",
};

const EVERYONE: Role[] = ["client", "staff", "admin", "support"];

export const NAV_ITEMS: INavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    roles: EVERYONE,
    group: "main",
  },
  {
    href: "/dashboard/book",
    label: "Book",
    icon: CalendarPlus,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/services",
    label: "All massages",
    icon: LayoutGrid,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/masters",
    label: "All masters",
    icon: UsersRound,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/appointments",
    label: "My bookings",
    icon: CalendarCheck,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/calendar",
    label: "Calendar",
    icon: CalendarDays,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/reminders",
    label: "Reminders",
    icon: BellRing,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/habits",
    label: "Habits",
    icon: Flame,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/onboarding",
    label: "Massage quiz",
    icon: Wand2,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/packages",
    label: "Packages",
    icon: Package,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/certificates",
    label: "Certificates",
    icon: Gift,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/shop",
    label: "Shop",
    icon: ShoppingBag,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/wallet",
    label: "Wallet",
    icon: Wallet,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/staff/appointments",
    label: "My sessions",
    icon: CalendarCheck,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/staff/clients",
    label: "My clients",
    icon: Users,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/staff/profile",
    label: "My master profile",
    icon: UserRound,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/admin/calendar",
    label: "Calendar",
    icon: CalendarDays,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/appointments",
    label: "All bookings",
    icon: CalendarCheck,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/clients",
    label: "Clients",
    icon: Users,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/team",
    label: "Team",
    icon: UsersRound,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/services",
    label: "Services",
    icon: Sparkles,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/masters",
    label: "Schedule",
    icon: CalendarClock,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/shop",
    label: "Shop",
    icon: Store,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/promos",
    label: "Promo codes",
    icon: Ticket,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/analytics",
    label: "Analytics",
    icon: ChartColumn,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/reports",
    label: "Reports and pay",
    icon: FileSpreadsheet,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/audit",
    label: "Activity log",
    icon: ScrollText,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: MESSAGES_PATH,
    label: "Messages",
    icon: MessagesSquare,
    roles: EVERYONE,
    group: "main",
  },
  {
    href: "/dashboard/profile",
    label: "Profile",
    icon: UserRound,
    roles: EVERYONE,
    group: "main",
  },
];

export function navFor(role: Role) {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

const MOBILE_MAIN: Record<Role, string[]> = {
  client: ["/dashboard", "/dashboard/book", "/dashboard/appointments", MESSAGES_PATH],
  staff: ["/dashboard", "/dashboard/staff/appointments", "/dashboard/staff/clients", MESSAGES_PATH],
  support: ["/dashboard", MESSAGES_PATH, "/dashboard/profile"],
  admin: ["/dashboard", "/dashboard/admin/calendar", "/dashboard/admin/appointments", "/dashboard/admin/clients"],
};

export function mobileNavFor(role: Role) {
  const items = navFor(role);
  const main = MOBILE_MAIN[role].map((href) => items.find((item) => item.href === href)).filter((item): item is INavItem => Boolean(item));

  return { main, more: items.filter((item) => !main.includes(item)) };
}

export function isActivePath(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
