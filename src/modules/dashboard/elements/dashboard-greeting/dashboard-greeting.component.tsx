import type { FC } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { formatLongDate } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import type { TFunction } from "@/shared/i18n";
import { LOCALE_TAGS } from "@/shared/i18n";

// interface
interface IProps {
  name: string;
  subtitle: string;
  actions?: {
    href: string;
    label: string;
    icon: LucideIcon;
    primary?: boolean;
  }[];
}

function greeting(hour: number, t: TFunction) {
  if (hour < 5) return t("Good night");
  if (hour < 12) return t("Good morning");
  if (hour < 18) return t("Good afternoon");

  return t("Good evening");
}

// component
const DashboardGreetingComponent: FC<Readonly<IProps>> = async (props) => {
  const { name, subtitle, actions = [], } = props;
  const locale = await getLocale();
  const t = await getT();
  const now = new Date();
  const firstName = name.split(/\s+/)[0] || name;

  // return
  return (
    <section className="relative mb-6 overflow-hidden rounded-3xl bg-[#1d4a3e] px-6 py-8 text-white sm:px-9 sm:py-10">
      <div
        className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full border border-white/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-2 -top-6 size-44 rounded-full border border-white/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-white/[0.05]"
        aria-hidden
      />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm capitalize text-white/60">
            {formatLongDate(now, LOCALE_TAGS[locale])}
          </p>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {greeting(now.getHours(), t)},{" "}
            <span className="text-[#f2c9a5]">{t(firstName)}</span>
          </h1>
          <p className="max-w-xl text-white/75">{t(subtitle)}</p>
        </div>
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map(({ href, label, icon: Icon, primary }) => (
              <Link
                key={href}
                href={href}
                className={
                  primary
                    ? "inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-[#1d4a3e] transition hover:bg-[#f2c9a5]"
                    : "inline-flex h-11 items-center gap-2 rounded-full border border-white/30 px-5 text-sm font-medium text-white transition hover:bg-white/10"
                }
              >
                <Icon className="size-4" /> {t(label)}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardGreetingComponent;
