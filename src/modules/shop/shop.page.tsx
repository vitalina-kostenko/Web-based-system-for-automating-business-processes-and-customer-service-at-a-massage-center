import Link from "next/link";
import { ExternalLink, Gift, Handshake, Leaf, MapPin, ShoppingBag } from "lucide-react";
import { givenMilestones } from "@/entities/habit";
import { CATEGORY_LABELS, claimedGiftMilestones, listOrders, listProducts, ORDER_STATUS_LABELS, pendingGifts, safePartnerUrl, type ProductCategory, ProductVisualComponent } from "@/entities/shop";
import { getBalance } from "@/entities/wallet";
import { buildProductDetails, BuyProductButtonsComponent, CancelOrderButtonComponent, ClaimGiftButtonComponent, PickupSelectComponent, ProductBrowserComponent, ProductDetailsButtonComponent } from "@/features/shop";
import { getPreferredLocationId, listLocations } from "@/entities/location";
import { requireUser } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { formatPrice } from "@/shared/utils/format.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";

const categories = Object.keys(CATEGORY_LABELS) as ProductCategory[];

// interface
interface IProps { category?: string }

// component
async function ShopPageComponent({ category }: IProps) {
  const t = await getT();
  const locale = await getLocale();
  const user = await requireUser();
  const active = categories.includes(category as ProductCategory) ? (category as ProductCategory) : undefined;
  const [locations, preferred] = await Promise.all([listLocations(), getPreferredLocationId(user.id)]);
  const pickupId = locations.some((l) => l.id === preferred) ? (preferred as string) : (locations[0]?.id ?? "");
  const [rows, orders, balance, reached, claimed, giftRows] = await Promise.all([
    listProducts({ category: active }),
    listOrders(user.id),
    getBalance(user.id),
    givenMilestones(user.id),
    claimedGiftMilestones(user.id),
    listProducts(),
  ]);
  const gifts = pendingGifts(reached, claimed);
  const giftable = giftRows.filter((r) => r.product.giftable && r.product.stock > 0);
  const openOrders = orders.filter((o) => o.status !== "completed" && o.status !== "cancelled");
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageTitle>{t("Магазин партнерів")}</PageTitle>
          <p className="text-sm text-muted">{t("Товари нашого спонсора: те саме, що майстри використовують на сеансах, для догляду вдома. Забираєте в центрі під час візиту.")}</p>
        </div>
        <Link href="/partners" className="btn-outline text-sm">
          <Leaf className="size-4" /> {t("Що ми використовуємо на сеансах")}</Link>
      </div>

      {locations.length > 0 && <PickupSelectComponent value={pickupId} locations={locations.map((l) => ({ id: l.id, city: l.city, address: l.address }))} />}

      {gifts.length > 0 && (
        <Card as="section" className="space-y-4 border-brand/40 bg-brand/5">
          <p className="flex items-center gap-2 font-medium">
            <Gift className="size-5 text-brand" /> {t("Вам подарунок за")}{" "}{gifts[0]} {t("днів звичок поспіль! Оберіть одне:")}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {giftable.map(({ product }) => (
              <div key={product.id} className="space-y-2 rounded-xl border border-border bg-surface p-3">
                <ProductVisualComponent category={product.category} productId={product.id} className="h-16 w-full" />
                <p className="text-sm font-medium">{t(product.name)}</p>
                <ClaimGiftButtonComponent milestone={gifts[0]} productId={product.id} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <nav className="flex flex-wrap gap-2">
        <Link href="/dashboard/shop" className={cn("chip-link", !active && "chip-active")}>
          {t("Усе")}</Link>
        {categories.map((c) => (
          <Link key={c} href={`/dashboard/shop?category=${c}`} className={cn("chip-link", active === c && "chip-active")}>
            {t(CATEGORY_LABELS[c])}
          </Link>
        ))}
      </nav>

      <ProductBrowserComponent
        listClassName="sm:grid-cols-2 xl:grid-cols-3"
        items={rows.map(({ product, partnerName }) => {
          const url = safePartnerUrl(product.partnerUrl);
          return {
            data: buildProductDetails(product, partnerName, formatPrice(product.price), t),
            node: (
            <Card as="article" className="flex h-full flex-col gap-3">
              <div className="relative">
                <ProductVisualComponent category={product.category} productId={product.id} className="h-44 w-full" />
                {product.usedInSessions && (
                  <span className="absolute left-2 top-2 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-medium text-brand">{t("На наших сеансах")}</span>
                )}
              </div>
              <div className="flex-1 space-y-1">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <Handshake className="size-3.5 text-brand" aria-hidden />
                  <span>{t("Від нашого спонсора")}: {t(partnerName)}</span>
                </p>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">{t(CATEGORY_LABELS[product.category])}</p>
                <h2 className="font-medium leading-snug">{t(product.name)}</h2>
                <p className="text-sm text-muted">{t(product.description)}</p>
                {product.usedInSessions && product.usedFor && (
                  <p className="flex gap-2 rounded-xl bg-soft px-3 py-2 text-xs">
                    <Leaf className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                    <span>
                      <span className="font-medium">{t("Використовуємо під час масажу:")}</span> {t(product.usedFor)}
                    </span>
                  </p>
                )}
                <ProductDetailsButtonComponent productId={product.id} label={t("Докладніше про товар")} className="block text-sm font-medium text-brand hover:underline" />
                {url && (
                  <a href={url} target="_blank" rel="noopener noreferrer sponsored" className="inline-flex items-center gap-1 text-xs text-brand">
                    {t("На сайті партнера")}{" "}<ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <p className="text-lg font-semibold">{formatPrice(product.price)}</p>
              <BuyProductButtonsComponent productId={product.id} price={product.price} stock={product.stock} walletBalance={balance} />
            </Card>
            ),
          };
        })}
      />

      <Card as="section" className="space-y-3">
        <h2 className="flex items-center gap-2 font-medium">
          <ShoppingBag className="size-4 text-brand" /> {t("Мої замовлення")}</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-muted">{t("Поки що немає. Тут з’являться покупки й подарунки.")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {orders.slice(0, 12).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium">{o.items.map((i) => `${t(i.name)} ×${i.quantity}`).join(", ")}</p>
                  <p className="text-xs text-muted">
                    {o.createdAt.toLocaleDateString(LOCALE_TAGS[locale])} · {o.paidWith === "gift" ? t("Подарунок") : formatPrice(o.total)}
                    {o.city && (
                      <>
                        {" "}
                        · <MapPin className="inline size-3" /> {t(o.city)}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs", o.status === "ready" ? "bg-brand/10 text-brand" : "bg-soft text-muted")}>
                    {t(ORDER_STATUS_LABELS[o.status])}
                  </span>
                  {openOrders.some((x) => x.id === o.id) && o.status !== "ready" && <CancelOrderButtonComponent orderId={o.id} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default ShopPageComponent;
