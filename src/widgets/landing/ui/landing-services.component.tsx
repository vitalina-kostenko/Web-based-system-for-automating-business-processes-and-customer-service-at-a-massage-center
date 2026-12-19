"use client";

import { useMemo, useState } from "react";
import { ServiceCard } from "@/entities/service/client";
import { cn } from "@/shared/utils/cn.util";

// interface
type LandingServicesProps = {
  services: { id: string; name: string; description: string; category: string; durationMin: number; price: number; rating?: { average: number; total: number } }[];
};

const ALL = "Усі";

// component
export function LandingServices({ services }: LandingServicesProps) {
  const [category, setCategory] = useState(ALL);
  const categories = useMemo(() => [ALL, ...Array.from(new Set(services.map((s) => s.category)))], [services]);
  const visible = category === ALL ? services : services.filter((s) => s.category === category);
  // return
  return (
    <section id="services" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-4">Наші послуги</h2>
      {categories.length > 2 && (
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Категорії послуг">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === category}
              onClick={() => setCategory(item)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                item === category ? "border-brand bg-brand text-white dark:text-bg" : "border-border bg-surface hover:bg-soft",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      )}
      {visible.length === 0 ? (
        <p className="text-sm text-muted">Послуги скоро з&apos;являться.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((service) => (
            <ServiceCard key={service.id} {...service} />
          ))}
        </div>
      )}
    </section>
  );
}
