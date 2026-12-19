"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Ban, CalendarCheck, Clock, ListChecks, Sparkles, TriangleAlert, Users, X } from "lucide-react";
import { genericDetails, MEDICAL_NOTE, serviceDetails } from "@/entities/service/client";
import { formatPrice } from "@/shared/utils/format.util";
import { Badge } from "@/shared/ui";

// interface
export type PanelService = { id: string; name: string; description: string; category: string; durationMin: number; price: number };

function Section({ icon: Icon, title, items, tone }: { icon: typeof Ban; title: string; items: string[]; tone?: "warn" }) {
  // return
  return (
    <section className={tone === "warn" ? "rounded-2xl border border-warn/40 bg-warn/10 p-4" : ""}>
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className={tone === "warn" ? "size-4 text-warn" : "size-4 text-brand"} /> {title}
      </h4>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-border">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

// component
export function ServiceDetailsPanel({ service, onClose }: { service: PanelService; onClose: () => void }) {
  const details = serviceDetails[service.name] ?? genericDetails;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // return
  return (
    <aside aria-label={`Деталі: ${service.name}`} className="card flex max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto p-6 lg:sticky lg:top-24">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge>{service.category}</Badge>
          <h3 className="font-display text-2xl font-semibold leading-tight">{service.name}</h3>
        </div>
        <button type="button" aria-label="Закрити деталі" onClick={onClose} className="rounded-full p-1.5 text-muted transition hover:bg-soft">
          <X className="size-5" />
        </button>
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5 text-muted">
          <Clock className="size-4" /> {service.durationMin} хв
        </span>
        <span className="font-semibold">{formatPrice(service.price)}</span>
      </p>
      <p className="text-sm leading-relaxed">{details.goal}</p>
      <Section icon={Users} title="Кому підійде" items={details.forWhom} />
      <Section icon={Sparkles} title="Що ви отримаєте" items={details.effects} />
      <Section icon={Ban} title="Протипоказання" items={details.contraindications} tone="warn" />
      <Section icon={ListChecks} title="Як підготуватися" items={details.preparation} />
      <p className="flex gap-2 rounded-2xl bg-soft p-3 text-xs text-muted">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {MEDICAL_NOTE}
      </p>
      <Link href={`/dashboard/book?service=${service.id}`} className="btn-primary sticky bottom-0 justify-center">
        <CalendarCheck className="size-4" /> Записатися на цю процедуру <ArrowRight className="size-4" />
      </Link>
    </aside>
  );
}
