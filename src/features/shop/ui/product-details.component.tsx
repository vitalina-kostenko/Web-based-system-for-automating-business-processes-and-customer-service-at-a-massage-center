"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Factory, FlaskConical, Handshake, Leaf, ShoppingBag, TriangleAlert, Wrench, X } from "lucide-react";
import { useT } from "@/shared/i18n";
import type { ProductDetailsData } from "../lib/product-details.util";

// interface
type ProductDetailsButtonProps = { data: ProductDetailsData; label: string; className?: string; buyHref?: string };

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

// component
export function ProductDetailsButton({ data, label, className, buyHref }: ProductDetailsButtonProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);
  // return
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={data.name}
            onClick={(event) => event.stopPropagation()}
            className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-surface shadow-xl"
          >
            <button
              type="button"
              aria-label={t("Закрити")}
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-fg transition hover:bg-white"
            >
              <X className="size-5" />
            </button>
            {data.photo && <img src={data.photo} alt="" className="h-64 w-full rounded-t-3xl object-cover" />}
            <div className="space-y-4 p-6">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">{data.category}</p>
                <h2 className="font-display text-2xl font-semibold leading-tight">{data.name}</h2>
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
                {buyHref && (
                  <Link href={buyHref} className="btn-primary">
                    <ShoppingBag className="size-4" /> {t("Купити в центрі")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
