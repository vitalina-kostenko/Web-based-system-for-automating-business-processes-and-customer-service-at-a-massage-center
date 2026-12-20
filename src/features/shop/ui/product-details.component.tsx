"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Factory, FlaskConical, Handshake, Leaf, ShoppingBag, TriangleAlert, Wrench, X } from "lucide-react";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";
import type { ProductDetailsData } from "../lib/product-details.util";

// interface
type ProductDetailsButtonProps = { productId: string; label: string; className?: string };
type ProductBrowserProps = {
  items: { data: ProductDetailsData; node: ReactNode }[];
  /** Tailwind column classes of the list while no card is open. */
  listClassName: string;
};

// constant
const PanelContext = createContext<{ openId: string | null; toggle: (id: string) => void } | null>(null);

function Fact({ icon: Icon, title, text }: { icon: typeof Leaf; title: string; text: string }) {
  if (!text) return null;
  // return
  return (
    <section className="rounded-2xl bg-soft p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-brand" aria-hidden /> {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted">{text}</p>
    </section>
  );
}

function ProductPanel({ data, onClose }: { data: ProductDetailsData; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  // Bring the opened card into view, the same way the massage catalog does.
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [data.id]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // return
  return (
    <aside
      ref={ref}
      aria-label={data.name}
      className="card scroll-mt-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-0 overflow-y-auto p-0 sm:p-0 lg:sticky lg:top-24"
    >
      <div className="relative h-64 shrink-0 overflow-hidden rounded-t-3xl bg-soft">
        {data.photo && <img src={data.photo} alt="" className="absolute inset-0 size-full object-cover" />}
        <span className="absolute left-5 top-5 rounded-full bg-[#1d4a3e] px-3.5 py-1.5 text-xs font-medium text-white">{data.category}</span>
        <button
          type="button"
          aria-label={t("Закрити")}
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-fg transition hover:bg-white"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="space-y-4 p-6">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold leading-tight">{data.name}</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <Handshake className="size-4 text-brand" aria-hidden /> {t("Від нашого спонсора")}: {data.partner}
          </p>
        </div>
        <p>{data.description}</p>
        {data.usedFor && <Fact icon={Leaf} title={t("Використовуємо під час масажу:")} text={data.usedFor} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <Fact icon={FlaskConical} title={t("Склад")} text={data.composition} />
          <Fact icon={Factory} title={t("Походження")} text={data.origin} />
        </div>
        <Fact icon={Wrench} title={t("Як користуватися")} text={data.usage} />
        <Fact icon={TriangleAlert} title={t("Застереження")} text={data.caution} />
        <p className="text-xs text-muted">{t("Демонстраційні дані: товари вигаданого партнера для навчального проєкту.")}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="text-2xl font-semibold">{data.price}</p>
            <p className="text-xs text-muted">{t("Забрати можна в центрі під час візиту")}</p>
          </div>
          {data.buyHref && (
            <Link href={data.buyHref} className="btn-primary">
              <ShoppingBag className="size-4" /> {t("Купити в центрі")}
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}

// component
export function ProductBrowser({ items, listClassName }: ProductBrowserProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.data.id === openId)?.data;
  // return
  return (
    <PanelContext.Provider value={{ openId, toggle: (id) => setOpenId((current) => (current === id ? null : id)) }}>
      <div className={cn("grid items-start gap-6", open && "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]")}>
        <div className={cn("grid gap-4", open ? "lg:grid-cols-1" : listClassName)}>
          {items.map((item) => (
            <div key={item.data.id} className={cn("rounded-3xl", item.data.id === openId && "ring-2 ring-brand")}>
              {item.node}
            </div>
          ))}
        </div>
        {open && <ProductPanel data={open} onClose={() => setOpenId(null)} />}
      </div>
    </PanelContext.Provider>
  );
}

export function ProductDetailsButton({ productId, label, className }: ProductDetailsButtonProps) {
  const context = useContext(PanelContext);
  // return
  return (
    <button type="button" className={className} onClick={() => context?.toggle(productId)}>
      {label}
    </button>
  );
}
