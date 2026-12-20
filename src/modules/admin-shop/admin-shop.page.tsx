import { CATEGORY_LABELS, listAllOrders, listPartners, listProducts, ORDER_STATUS_LABELS } from "@/entities/shop";
import { AdvanceOrderButtonComponent, PartnerAdminFormComponent, ProductAdminFormComponent } from "@/features/shop";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";

// component
async function AdminShopPageComponent() {
  const t = await getT();
  await requireAdmin();
  const [orders, products, partners] = await Promise.all([listAllOrders(), listProducts({ includeInactive: true }), listPartners()]);
  const open = orders.filter((o) => o.status === "paid" || o.status === "ready");
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Магазин і партнери")}</PageTitle>
        <p className="text-sm text-muted">{t("Видача замовлень, залишки, посилання на партнера і хто показується на головній.")}</p>
      </div>

      <Card as="section" className="space-y-3">
        <h2 className="font-medium">{t("До видачі (")}{open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted">{t("Відкритих замовлень немає.")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {open.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <p className="font-medium">
                    {t(o.client)} · {o.items.map((i) => `${t(i.name)} ×${i.quantity}`).join(", ")}
                  </p>
                  <p className="text-xs text-muted">
                    {o.paidWith === "gift" ? t("Подарунок") : formatPrice(o.total)} · {t(o.city ?? "місто не обрано")} · {t(ORDER_STATUS_LABELS[o.status])}
                  </p>
                </div>
                {o.status === "paid" ? (
                  <AdvanceOrderButtonComponent orderId={o.id} to="ready" label={t("Зібрано")} />
                ) : (
                  <AdvanceOrderButtonComponent orderId={o.id} to="completed" label={t("Видано")} />
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="font-medium">{t("Партнери")}</h2>
        {partners.map((p) => (
          <Card key={p.id}>
            <PartnerAdminFormComponent partner={{ id: p.id, name: p.name, website: p.website, description: p.description, isOfficial: p.isOfficial, demo: p.demo }} />
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">{t("Товари")}</h2>
        {products.map(({ product }) => (
          <Card className="space-y-2" key={product.id}>
            <p className="text-sm font-medium">
              {t(product.name)} <span className="font-normal text-muted">· {t(CATEGORY_LABELS[product.category])}</span>
            </p>
            <ProductAdminFormComponent
              product={{
                id: product.id,
                price: product.price,
                stock: product.stock,
                partnerUrl: product.partnerUrl,
                active: product.active,
                giftable: product.giftable,
                usedInSessions: product.usedInSessions,
              }}
            />
          </Card>
        ))}
      </section>
    </div>
  );
}

export default AdminShopPageComponent;
