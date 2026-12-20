import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ChartColumn,
  LayoutDashboard,
  LayoutGrid,
  Flame,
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

export const NAV_GROUP_LABELS: Record<INavItem["group"], string> = {
  main: "Основне",
  work: "Робота",
  manage: "Керування центром",
};

const EVERYONE: Role[] = ["client", "staff", "admin", "support"];

export const NAV_ITEMS: INavItem[] = [
  {
    href: "/dashboard",
    label: "Огляд",
    icon: LayoutDashboard,
    roles: EVERYONE,
    group: "main",
  },
  {
    href: "/dashboard/book",
    label: "Запис",
    icon: CalendarPlus,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/services",
    label: "Усі масажі",
    icon: LayoutGrid,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/masters",
    label: "Усі майстри",
    icon: UsersRound,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/appointments",
    label: "Мої записи",
    icon: CalendarCheck,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/calendar",
    label: "Календар",
    icon: CalendarDays,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/reminders",
    label: "Нагадування",
    icon: BellRing,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/habits",
    label: "Звички",
    icon: Flame,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/onboarding",
    label: "Підбір масажу",
    icon: Wand2,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/packages",
    label: "Пакети",
    icon: Package,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/shop",
    label: "Магазин",
    icon: ShoppingBag,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/wallet",
    label: "Гаманець",
    icon: Wallet,
    roles: ["client"],
    group: "main",
  },
  {
    href: "/dashboard/staff/appointments",
    label: "Мої сеанси",
    icon: CalendarCheck,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/staff/clients",
    label: "Мої клієнти",
    icon: Users,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/staff/profile",
    label: "Мій профіль майстра",
    icon: UserRound,
    roles: ["staff"],
    group: "work",
  },
  {
    href: "/dashboard/admin/calendar",
    label: "Календар",
    icon: CalendarDays,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/appointments",
    label: "Всі записи",
    icon: CalendarCheck,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/clients",
    label: "Клієнти",
    icon: Users,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/team",
    label: "Команда",
    icon: UsersRound,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/services",
    label: "Послуги",
    icon: Sparkles,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/masters",
    label: "Графік",
    icon: CalendarClock,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/shop",
    label: "Магазин",
    icon: Store,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/promos",
    label: "Промокоди",
    icon: Ticket,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/analytics",
    label: "Аналітика",
    icon: ChartColumn,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/admin/audit",
    label: "Журнал дій",
    icon: ScrollText,
    roles: ["admin"],
    group: "manage",
  },
  {
    href: "/dashboard/messages",
    label: "Повідомлення",
    icon: MessagesSquare,
    roles: EVERYONE,
    group: "main",
  },
  {
    href: "/dashboard/profile",
    label: "Профіль",
    icon: UserRound,
    roles: EVERYONE,
    group: "main",
  },
];

export function navFor(role: Role) {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
