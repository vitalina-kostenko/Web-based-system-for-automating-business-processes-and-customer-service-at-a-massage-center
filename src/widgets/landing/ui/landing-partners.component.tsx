import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { categoryLabels, type ProductCategory } from "@/entities/shop/client";
import { ProductVisual } from "@/widgets/product-visual";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type LandingPartnersProps = {
  partners: { id: string; name: string; description: string; demo: boolean }[];
  products: {
    id: string;
    name: string;
    category: ProductCategory;
    usedFor: string;
  }[];
};

// component
export async function LandingPartners({ partners, products }: LandingPartnersProps) {
  const t = await getT();
  if (!partners.length && !products.length) return null;
  // return
  return (
    <section id="partners" className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid gap-8 rounded-3xl border border-border bg-surface p-6 md:grid-cols-[1fr_1.4fr] md:p-10">
        <div className="space-y-4">
          <p className="text-sm font-medium text-brand">{t("Відкрито про склад")}</p>
          <h2 className="page-title">{t("Ви знаєте, що на вашій шкірі")}</h2>
          <p className="text-muted">
            {t("Публікуємо повний список масел і засобів, які використовують майстри. Сподобалось на сеансі — заберіть додому.")}</p>
          {partners.map((p) => (
            <div key={p.id} className="rounded-2xl bg-soft p-4">
              <p className="flex items-start gap-2 font-medium">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" />
                <span>
                  {t("Офіційний партнер:")}{" "}{t(p.name)}
                  {p.demo && (
                    <span className="ml-2 inline-block rounded-full bg-surface px-2 py-0.5 align-middle text-xs font-normal text-muted">
                      {t("демо")}</span>
                  )}
                </span>
              </p>
              <p className="mt-1 text-sm text-muted">{t(p.description)}</p>
            </div>
          ))}
          <Link href="/partners" className="btn-primary">
            {t("Повний список")}{" "}<ArrowRight className="size-4" />
          </Link>
        </div>
        <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
          {products.slice(0, 4).map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-bg/60 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <ProductVisual
                category={p.category}
                productId={p.id}
                className="h-28 w-full shrink-0"
              />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {t(categoryLabels[p.category])}
                </p>
                <p className="font-display text-base font-semibold leading-snug">
                  {t(p.name)}
                </p>
                <p className="text-sm text-muted">{t(p.usedFor)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
