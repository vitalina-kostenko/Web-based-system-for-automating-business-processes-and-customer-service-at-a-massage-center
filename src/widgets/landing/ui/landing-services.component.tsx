"use client";

import { useMemo, useState } from "react";
import { ServiceCard } from "@/entities/service/client";
import { ServiceDetailsPanel } from "./service-details-panel.component";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
type LandingServicesProps = {
  services: {
    id: string;
    name: string;
    description: string;
    category: string;
    durationMin: number;
    price: number;
    rating?: { average: number; total: number };
  }[];
  // Inside the dashboard: no section anchor/heading padding, optionally opens one service straight away.
  embedded?: boolean;
  initialOpenId?: string;
};

const ALL = "Усі";

// component
export function LandingServices({ services, embedded = false, initialOpenId }: LandingServicesProps) {
  const t = useT();
  const [category, setCategory] = useState(ALL);
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null);
  const open = services.find((s) => s.id === openId) ?? null;
  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(services.map((s) => s.category)))],
    [services],
  );
  const visible =
    category === ALL
      ? services
      : services.filter((s) => s.category === category);
  // return
  return (
    <section id={embedded ? undefined : "services"} className={embedded ? "" : "mx-auto max-w-6xl px-4 py-12"}>
      {!embedded && <h2 className="page-title mb-4">{t("Наші послуги")}</h2>}
      {categories.length > 2 && (
        <div
          className="mb-6 flex flex-wrap gap-2"
          role="tablist"
          aria-label={t("Категорії послуг")}
        >
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === category}
              onClick={() => setCategory(item)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                item === category
                  ? "border-brand bg-brand text-white dark:text-bg"
                  : "border-border bg-surface hover:bg-soft",
              )}
            >
              {t(item)}
            </button>
          ))}
        </div>
      )}
      {visible.length === 0 ? (
        <p className="text-sm text-muted">{t("Послуги скоро з'являться.")}</p>
      ) : (
        <div
          className={cn(
            "grid items-start gap-6",
            open && "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]",
          )}
        >
          <div
            className={cn(
              "grid gap-4 sm:grid-cols-2",
              open ? "lg:grid-cols-1" : "lg:grid-cols-3",
            )}
          >
            {visible.map((service) => (
              <ServiceCard
                key={service.id}
                {...service}
                selected={service.id === openId}
                onSelect={() =>
                  setOpenId(service.id === openId ? null : service.id)
                }
              />
            ))}
          </div>
          {open && (
            <ServiceDetailsPanel
              service={open}
              onClose={() => setOpenId(null)}
            />
          )}
        </div>
      )}
    </section>
  );
}
