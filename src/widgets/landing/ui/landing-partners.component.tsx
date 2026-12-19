import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { categoryLabels, type ProductCategory } from "@/entities/shop/client";
import { ProductVisual } from "@/widgets/product-visual";

// interface
type LandingPartnersProps = {
  partners: { id: string; name: string; description: string; demo: boolean }[];
  products: { id: string; name: string; category: ProductCategory; usedFor: string }[];
};

// component
export function LandingPartners({ partners, products }: LandingPartnersProps) {
  if (!partners.length && !products.length) return null;
  // return
  return (
    <section id="partners" className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid gap-8 rounded-3xl border border-border bg-surface p-6 md:grid-cols-[1fr_1.4fr] md:p-10">
        <div className="space-y-4">
          <p className="text-sm font-medium text-brand">Відкрито про склад</p>
          <h2 className="page-title">Ви знаєте, що на вашій шкірі</h2>
          <p className="text-muted">Публікуємо повний список масел і засобів, які використовують майстри. Сподобалось на сеансі — заберіть додому.</p>
          {partners.map((p) => (
            <div key={p.id} className="rounded-2xl bg-soft p-4">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <BadgeCheck className="size-4 text-brand" /> Офіційний партнер: {p.name}
                {p.demo && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-normal text-muted">демо</span>}
              </p>
              <p className="mt-1 text-sm text-muted">{p.description}</p>
            </div>
          ))}
          <Link href="/partners" className="btn-primary">
            Повний список <ArrowRight className="size-4" />
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.slice(0, 4).map((p) => (
            <li key={p.id} className="flex gap-3 rounded-2xl border border-border p-3">
              <ProductVisual category={p.category} className="size-14 shrink-0" />
              <div>
                <p className="text-xs text-muted">{categoryLabels[p.category]}</p>
                <p className="text-sm font-medium leading-snug">{p.name}</p>
                <p className="text-xs text-muted">{p.usedFor}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
