import { categoryLabels, listAllOrders, listPartners, listProducts, orderStatusLabels } from "@/entities/shop";
import { AdvanceOrderButton, PartnerAdminForm, ProductAdminForm } from "@/features/shop";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";

// component
export async function AdminShopPage() {
  await requireAdmin();
  const [orders, products, partners] = await Promise.all([listAllOrders(), listProducts({ includeInactive: true }), listPartners()]);
  const open = orders.filter((o) => o.status === "paid" || o.status === "ready");
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Магазин і партнери</h1>
        <p className="text-sm text-muted">Видача замовлень, залишки, посилання на партнера і хто показується на головній.</p>
      </div>

      <section className="card space-y-3">
        <h2 className="font-medium">До видачі ({open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted">Відкритих замовлень немає.</p>
        ) : (
          <ul className="divide-y divide-border">
            {open.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <p className="font-medium">
                    {o.client} · {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                  </p>
                  <p className="text-xs text-muted">
                    {o.paidWith === "gift" ? "Подарунок" : formatPrice(o.total)} · {o.city ?? "місто не обрано"} · {orderStatusLabels[o.status]}
                  </p>
                </div>
                {o.status === "paid" ? (
                  <AdvanceOrderButton orderId={o.id} to="ready" label="Зібрано" />
                ) : (
                  <AdvanceOrderButton orderId={o.id} to="completed" label="Видано" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Партнери</h2>
        {partners.map((p) => (
          <div key={p.id} className="card">
            <PartnerAdminForm partner={{ id: p.id, name: p.name, website: p.website, description: p.description, isOfficial: p.isOfficial, demo: p.demo }} />
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Товари</h2>
        {products.map(({ product }) => (
          <div key={product.id} className="card space-y-2">
            <p className="text-sm font-medium">
              {product.name} <span className="font-normal text-muted">· {categoryLabels[product.category]}</span>
            </p>
            <ProductAdminForm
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
          </div>
        ))}
      </section>
    </div>
  );
}
