import { BadgeCheck, ExternalLink } from "lucide-react";
import { categoryLabels, listPartners, listProducts, safePartnerUrl } from "@/entities/shop";
import { formatPrice } from "@/shared/utils/format.util";
import { buildProductDetails, ProductDetailsButton } from "@/features/shop";
import { LandingFooter, LandingHeader } from "@/widgets/landing";
import { ProductVisual } from "@/widgets/product-visual";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function PartnersPage() {
  const t = await getT();
  const [partners, used] = await Promise.all([listPartners(), listProducts({ usedOnly: true })]);
  // return
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        <div className="max-w-2xl space-y-2">
          <h1 className="page-title">{t("Що ми використовуємо на сеансах")}</h1>
          <p className="text-muted">
            {t("Відкритий список: кожне масло, свічка й приладдя, яких торкається ваша шкіра. Склад і призначення без секретів, а все це можна купити для дому в нашому центрі.")}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {used.map(({ product, partnerName }) => {
            const url = safePartnerUrl(product.partnerUrl);
            return (
              <article key={product.id} id={product.id} className="card flex gap-4">
                <ProductVisual category={product.category} productId={product.id} className="size-24 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs text-muted">
                    {t(categoryLabels[product.category])} · {t(partnerName)}
                  </p>
                  <h2 className="font-medium">{t(product.name)}</h2>
                  {product.usedFor && <p className="text-sm"><span className="text-muted">{t("На сеансах:")}{" "}</span>{t(product.usedFor)}</p>}
                  <p className="text-sm text-muted">{t(product.description)}</p>
                  <p className="flex flex-wrap items-center gap-3 pt-1 text-sm">
                    <span className="font-semibold">{formatPrice(product.price)}</span>
                    <ProductDetailsButton
                      data={buildProductDetails(product, partnerName, formatPrice(product.price), t)}
                      label={t("Купити в центрі")}
                      className="text-brand hover:underline"
                      buyHref={`/dashboard/shop?category=${product.category}`}
                    />
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex items-center gap-1 text-brand">
                        {t("Сайт партнера")}{" "}<ExternalLink className="size-3" />
                      </a>
                    )}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold">{t("Наші партнери")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {partners.map((p) => {
              const url = safePartnerUrl(p.website);
              return (
                <div key={p.id} className="card space-y-2">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {t(p.name)}
                    {p.isOfficial && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand">
                        <BadgeCheck className="size-3.5" /> {t("Офіційний партнер")}</span>
                    )}
                    {p.demo && <span className="rounded-full bg-soft px-2 py-0.5 text-xs text-muted">{t("демо")}</span>}
                  </p>
                  <p className="text-sm text-muted">{t(p.description)}</p>
                  {url && (
                    <a href={url} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex items-center gap-1 text-sm text-brand">
                      {t(new URL(url).hostname)} <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <LandingFooter />
    </>
  );
}
