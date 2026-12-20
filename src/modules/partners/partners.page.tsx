import { BadgeCheck, ExternalLink } from "lucide-react";
import { CATEGORY_LABELS, listPartners, listProducts, safePartnerUrl, ProductVisualComponent } from "@/entities/shop";
import { formatPrice } from "@/shared/utils/format.util";
import { buildProductDetails, ProductBrowserComponent, ProductDetailsButtonComponent } from "@/features/shop";
import { getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";

// component
async function PartnersPageComponent() {
  const t = await getT();
  const [partners, used] = await Promise.all([listPartners(), listProducts({ usedOnly: true })]);
  // return
  return (
    <>
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        <div className="max-w-2xl space-y-2">
          <PageTitle>{t("Що ми використовуємо на сеансах")}</PageTitle>
          <p className="text-muted">
            {t("Відкритий список: кожне масло, свічка й приладдя, яких торкається ваша шкіра. Склад і призначення без секретів, а все це можна купити для дому в нашому центрі.")}</p>
        </div>

        <ProductBrowserComponent
          listClassName="md:grid-cols-2"
          items={used.map(({ product, partnerName }) => {
            const url = safePartnerUrl(product.partnerUrl);
            return {
              data: buildProductDetails(product, partnerName, formatPrice(product.price), t, `/dashboard/shop?category=${product.category}`),
              node: (
              <Card as="article" className="flex h-full gap-4" id={product.id}>
                <ProductVisualComponent category={product.category} productId={product.id} className="size-24 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs text-muted">
                    {t(CATEGORY_LABELS[product.category])} · {t(partnerName)}
                  </p>
                  <h2 className="font-medium">{t(product.name)}</h2>
                  {product.usedFor && <p className="text-sm"><span className="text-muted">{t("На сеансах:")}{" "}</span>{t(product.usedFor)}</p>}
                  <p className="text-sm text-muted">{t(product.description)}</p>
                  <p className="flex flex-wrap items-center gap-3 pt-1 text-sm">
                    <span className="font-semibold">{formatPrice(product.price)}</span>
                    <ProductDetailsButtonComponent productId={product.id} label={t("Докладніше про товар")} className="text-brand hover:underline" />
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex items-center gap-1 text-brand">
                        {t("Сайт партнера")}{" "}<ExternalLink className="size-3" />
                      </a>
                    )}
                  </p>
                </div>
              </Card>
              ),
            };
          })}
        />

        <section className="space-y-4">
          <h2 className="text-xl font-semibold">{t("Наші партнери")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {partners.map((p) => {
              const url = safePartnerUrl(p.website);
              return (
                <Card className="space-y-2" key={p.id}>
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
                </Card>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}

export default PartnersPageComponent;
