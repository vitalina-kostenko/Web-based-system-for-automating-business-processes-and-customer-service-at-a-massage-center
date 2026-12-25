import type { FC } from "react";
import { CATEGORY_LABELS, listAllOrders, listPartners, listProducts, ORDER_STATUS_LABELS } from "@/entities/shop";
import { AdvanceOrderButtonComponent } from "@/modules/admin-shop/elements/advance-order-button";
import { PartnerAdminFormComponent } from "@/modules/admin-shop/elements/partner-admin-form";
import { ProductAdminFormComponent } from "@/modules/admin-shop/elements/product-admin-form";
import { PRODUCT_CHECKS, PRODUCT_STATES } from "@/modules/admin-shop/admin-shop.constants";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";

// interface
interface IProps { filters: Filters }

// module
const AdminShopModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const t = await getT();
  await requireAdmin();
  const [orders, products, partners] = await Promise.all([listAllOrders(), listProducts({ includeInactive: true }), listPartners()]);
  const open = orders.filter((o) => o.status === "paid" || o.status === "ready");

  const state = PRODUCT_CHECKS[filters.state];

  const found = products.filter(
    ({ product }) =>
      matchesText(filters.q, product.name, t(product.name)) &&
      (!filters.category || product.category === filters.category) &&
      (!filters.partner || product.partnerId === filters.partner) &&
      (!state || state(product)),
  );

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Product name" },
    { kind: "select", name: "category", all: "All categories", options: Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })) },
    { kind: "select", name: "partner", all: "All partners", options: partners.map((partner) => ({ value: partner.id, label: partner.name })) },
    { kind: "select", name: "state", all: "Any status", options: PRODUCT_STATES },
  ];

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Shop and partners")}</PageTitle>
        <p className="text-sm text-muted">{t("Order pickup, stock, partner links and who is shown on the home page.")}</p>
      </div>

      <Card as="section" className="space-y-3">
        <h2 className="font-medium">{t("To hand out (")}{open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted">{t("There are no open orders.")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {open.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <p className="font-medium">
                    {t(o.client)} · {o.items.map((i) => `${t(i.name)} ×${i.quantity}`).join(", ")}
                  </p>
                  <p className="text-xs text-muted">
                    {o.paidWith === "gift" ? t("Gift") : formatPrice(o.total)} · {t(o.city ?? "city not selected")} · {t(ORDER_STATUS_LABELS[o.status])}
                  </p>
                </div>
                {o.status === "paid" ? (
                  <AdvanceOrderButtonComponent orderId={o.id} to="ready" label={t("Collected")} />
                ) : (
                  <AdvanceOrderButtonComponent orderId={o.id} to="completed" label={t("Picked up")} />
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="font-medium">{t("Partners")}</h2>
        {partners.map((p) => (
          <Card key={p.id}>
            <PartnerAdminFormComponent partner={{ id: p.id, name: p.name, website: p.website, description: p.description, isOfficial: p.isOfficial, demo: p.demo }} />
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">{t("Products")}</h2>
        <FilterBarComponent fields={fields} found={found.length} />
        {products.length > 0 && found.length === 0 && <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
        {found.map(({ product }) => (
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
};

export default AdminShopModule;
