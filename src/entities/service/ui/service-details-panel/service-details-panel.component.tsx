"use client";

import Link from "next/link";
import { useEffect, useRef, type FC } from "react";
import Image from "next/image";
import { ArrowRight, Ban, CalendarCheck, Clock, HeartHandshake, ListChecks, Moon, ShoppingBag, Sun, Sparkles, Star, TriangleAlert, Users, Wallet, X } from "lucide-react";
import { GENERIC_AFTERCARE, GENERIC_DETAILS, MEDICAL_NOTE, routineFor, SERVICE_AFTERCARE, SERVICE_DETAILS, servicePhoto } from "@/entities/service/client";
import { formatPrice } from "@/shared/utils/format.util";
import { useT } from "@/shared/i18n";
import ServiceDetailsSectionComponent, { } from "@/entities/service/ui/service-details-section/service-details-section.component";
import { Card } from "@/shared/ui";

// interface
export interface IPanelService {
  id: string;
  name: string;
  description: string;
  category: string;
  durationMin: number;
  price: number;
  rating?: { average: number; total: number };
}

// interface
interface IProps {
  service: IPanelService;
  onClose: () => void;
}

// component
const ServiceDetailsPanelComponent: FC<Readonly<IProps>> = (props) => {
  const { service, onClose, } = props;
  const t = useT();
  const panelRef = useRef<HTMLElement>(null);
  const details = SERVICE_DETAILS[service.name] ?? GENERIC_DETAILS;
  const aftercare = details.aftercare ?? SERVICE_AFTERCARE[service.name] ?? GENERIC_AFTERCARE;
  const routine = routineFor(service.name);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [service.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facts = [
    { icon: Clock, label: t("Duration"), value: `${service.durationMin} min` },
    { icon: Wallet, label: t("Price"), value: formatPrice(service.price) },
    {
      icon: Star,
      label: t("Client rating"),
      value: service.rating
        ? `${service.rating.average.toFixed(1)} · ${service.rating.total}`
        : t("No reviews yet"),
    },
  ];

  // return
  return (
    <Card as="aside" className="scroll-mt-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-5 overflow-y-auto p-0 sm:p-0 lg:sticky lg:top-24" ref={panelRef} aria-label={t("Details: {name}", { name: service.name })}>
      <div className="relative shrink-0">
        <div className="relative h-64 overflow-hidden rounded-t-3xl bg-soft">
          <Image
            src={servicePhoto(service.name)}
            alt=""
            fill
            sizes="(min-width: 1024px) 400px, 100vw"
            className="object-cover"
          />
          <div
            className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full border border-white/40"
            aria-hidden
          />
          <span className="absolute left-5 top-5 rounded-full bg-[#1d4a3e] px-3.5 py-1.5 text-xs font-medium text-white">
            {t(service.category)}
          </span>
          <button
            type="button"
            aria-label={t("Close details")}
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-fg transition hover:bg-white"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="relative z-10 -mt-12 flex items-end justify-between gap-3 px-5">
          <div className="min-w-0 flex-1 rounded-2xl border border-border bg-surface px-5 py-4 shadow-[0_12px_28px_-14px_rgb(20_50_44/0.35)]">
            <p className="text-xs font-medium uppercase tracking-wider text-brand">
              {t("Calma treatment")}</p>
            <h3 className="mt-1 font-display text-3xl font-semibold leading-tight">
              {t(service.name)}
            </h3>
          </div>
          <div className="float-slow flex size-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-surface bg-[#1d4a3e] text-center text-white shadow-[0_12px_28px_-12px_rgb(20_50_44/0.5)]">
            <span className="text-lg font-semibold leading-none">
              {formatPrice(service.price)}
            </span>
            <span className="mt-1 text-[11px] text-white/70">
              {service.durationMin} {t("min")}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-5 px-6 pb-6">
        <dl className="grid grid-cols-3 gap-3">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-2xl border border-border p-3.5">
              <Icon className="size-4 text-brand" />
              <dd className="mt-1.5 text-lg font-semibold leading-tight">
                {t(value)}
              </dd>
              <dt className="text-xs text-muted">{t(label)}</dt>
            </div>
          ))}
        </dl>
        <p className="text-base leading-relaxed">{t(details.goal)}</p>
        <div className="grid gap-4 md:grid-cols-2">
          <ServiceDetailsSectionComponent icon={Users} title={t("Who it suits")} items={details.forWhom} />
          <ServiceDetailsSectionComponent
            icon={Sparkles}
            title={t("What you get")}
            items={details.effects}
          />
          <ServiceDetailsSectionComponent
            icon={Ban}
            title={t("Contraindications")}
            items={details.contraindications}
            tone="warn"
          />
          <ServiceDetailsSectionComponent
            icon={ListChecks}
            title={t("What to do before your massage")}
            items={details.preparation}
          />
          <ServiceDetailsSectionComponent
            icon={HeartHandshake}
            title={t("What to do after your massage")}
            items={aftercare}
          />
        </div>
        {routine && (
          <section className="space-y-4 rounded-2xl border border-border p-5">
            <h4 className="text-base font-semibold">{t(routine.title)}</h4>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl bg-soft p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Sun className="size-4 text-brand" /> {t("Morning")}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {routine.morning.map((item) => (
                    <li key={item}>{t(item)}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-soft p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Moon className="size-4 text-brand" /> {t("Evening")}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-muted">
                  {routine.evening.map((item) => (
                    <li key={item}>{t(item)}</li>
                  ))}
                </ul>
              </div>
            </div>
            {routine.howTo && routine.howToTitle && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">{t(routine.howToTitle)}</p>
                <ol className="space-y-2 text-sm text-muted">
                  {routine.howTo.map((step, index) => (
                    <li key={step} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                        {index + 1}
                      </span>
                      <span className="pt-0.5">{t(step)}</span>
                    </li>
                  ))}
                </ol>
                {routine.howToNote && <p className="text-xs text-muted">{t(routine.howToNote)}</p>}
              </div>
            )}
            <Link href={`/dashboard/shop?category=${routine.shop}`} className="btn-outline text-sm">
              <ShoppingBag className="size-4" /> {t("Find in the shop")}
            </Link>
          </section>
        )}
        <p className="flex gap-2 rounded-2xl bg-soft p-3.5 text-xs text-muted">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {t(MEDICAL_NOTE)}
        </p>
        <Link
          href={`/dashboard/book?service=${service.id}`}
          className="btn-primary h-12 justify-center text-base"
        >
          <CalendarCheck className="size-5" /> {t("Book this treatment")}{" "}
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </Card>
  );
};

export default ServiceDetailsPanelComponent;
