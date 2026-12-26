import type { FC } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { CATEGORY_LABELS, type ProductCategory } from "@/entities/shop/client";
import { ProductVisualComponent } from "@/entities/shop/ui/product-visual";
import { getLocalePath, getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps {
  partners: { id: string; name: string; description: string; demo: boolean }[];
  products: {
    id: string;
    name: string;
    category: ProductCategory;
    usedFor: string;
  }[];
}

// component
const PartnersSectionComponent: FC<Readonly<IProps>> = async (props) => {
  const { partners, products } = props;
  const t = await getT();
  const to = await getLocalePath();
  if (!partners.length && !products.length) return null;

  // return
  return (
    <section id="partners" className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid gap-8 rounded-3xl border border-border bg-surface p-6 md:grid-cols-[1fr_1.4fr] md:p-10">
        <div className="space-y-4">
          <p className="text-sm font-medium text-brand">{t("Open about ingredients")}</p>
          <h2 className="page-title">{t("Do you know what is on your skin")}</h2>
          <p className="text-muted">
            {t("We publish the full list of oils and products our masters use. Liked it in a session? Take it home.")}</p>
          {partners.map((p) => (
            <div key={p.id} className="rounded-2xl bg-soft p-4">
              <p className="flex items-start gap-2 font-medium">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" />
                <span>
                  {t("Official partner:")}{" "}{t(p.name)}
                  {p.demo && (
                    <span className="ml-2 inline-block rounded-full bg-surface px-2 py-0.5 align-middle text-xs font-normal text-muted">
                      {t("demo")}</span>
                  )}
                </span>
              </p>
              <p className="mt-1 text-sm text-muted">{t(p.description)}</p>
            </div>
          ))}
          <Link href={to("/partners")} className="btn-primary">
            {t("Full list")}{" "}<ArrowRight className="size-4" />
          </Link>
        </div>
        <ul className="grid auto-rows-fr gap-3 sm:grid-cols-2">
          {products.slice(0, 4).map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-bg/60 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <ProductVisualComponent
                category={p.category}
                productId={p.id}
                className="h-28 w-full shrink-0"
              />
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {t(CATEGORY_LABELS[p.category])}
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
};

export default PartnersSectionComponent;
