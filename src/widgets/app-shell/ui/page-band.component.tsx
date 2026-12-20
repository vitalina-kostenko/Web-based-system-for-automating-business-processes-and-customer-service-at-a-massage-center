"use client";

import { usePathname } from "next/navigation";
import type { Role } from "@/shared/constants/roles.constants";
import { formatLongDate } from "@/shared/utils/format.util";
import { navFor, navGroupLabels } from "../model/nav.config";
import { useT, localeTags, useLocale } from "@/shared/i18n";

// interface
type PageBandProps = { role: Role };

// component
// Dark title band shown on every section page that has an entry in the navigation (the overview has its own greeting).
export function PageBand({ role }: PageBandProps) {
  const locale = useLocale();
  const t = useT();
  const pathname = usePathname();
  const item = navFor(role).find(
    (entry) => entry.href !== "/dashboard" && entry.href === pathname,
  );
  if (!item) return null;
  const Icon = item.icon;
  // return
  return (
    <section
      data-band
      className="relative mb-6 overflow-hidden rounded-3xl bg-[#1d4a3e] px-6 py-6 text-white sm:px-8"
    >
      <div
        className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full border border-white/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 right-24 size-40 rounded-full bg-white/[0.05]"
        aria-hidden
      />
      <div className="relative flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 text-[#f2c9a5]">
          <Icon className="size-6" />
        </span>
        <div>
          <p className="text-xs text-white/60">
            {t(navGroupLabels[item.group])} · <span className="capitalize">{formatLongDate(new Date(), localeTags[locale])}</span>
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {t(item.label)}
          </h1>
        </div>
      </div>
    </section>
  );
}
