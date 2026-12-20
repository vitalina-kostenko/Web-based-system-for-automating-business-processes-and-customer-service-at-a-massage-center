"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Factory, FlaskConical, Handshake, Leaf, ShoppingBag, TriangleAlert, Wrench, X } from "lucide-react";
import { useT } from "@/shared/i18n";
import type { IProductDetailsData } from "@/features/shop/lib/product-details.util";
import ProductFactComponent, { } from "@/features/shop/ui/product-fact.component";
import { Card } from "@/shared/ui";

// interface
interface IProps { data: IProductDetailsData; onClose: () => void }

// component
function ProductPanelComponent({ data, onClose }: IProps) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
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
    <Card as="aside" className="scroll-mt-24 flex max-h-[calc(100dvh-7rem)] flex-col gap-0 overflow-y-auto p-0 sm:p-0 lg:sticky lg:top-24" ref={ref} aria-label={data.name}>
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
        {data.usedFor && <ProductFactComponent icon={Leaf} title={t("Використовуємо під час масажу:")} text={data.usedFor} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <ProductFactComponent icon={FlaskConical} title={t("Склад")} text={data.composition} />
          <ProductFactComponent icon={Factory} title={t("Походження")} text={data.origin} />
        </div>
        <ProductFactComponent icon={Wrench} title={t("Як користуватися")} text={data.usage} />
        <ProductFactComponent icon={TriangleAlert} title={t("Застереження")} text={data.caution} />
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
    </Card>
  );
}

export default ProductPanelComponent;
