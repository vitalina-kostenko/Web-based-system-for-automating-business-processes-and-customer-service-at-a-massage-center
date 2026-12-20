import Link from "next/link";
import { ClipboardList, HeartPulse, MessagesSquare } from "lucide-react";
import { PAID_OFFERS, type PaidOfferId } from "@/shared/constants/wellness.constants";
import { Badge, Card } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { consultationServiceId?: string }

const ICONS: Record<PaidOfferId, typeof ClipboardList> = {
  consultation: MessagesSquare,
  plan: ClipboardList,
  tracking: HeartPulse,
};

// component
async function PaidOffersComponent({ consultationServiceId }: IProps) {
  const t = await getT();
  // return
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-semibold">{t("Індивідуальний супровід")}</h2>
        <p className="text-sm text-muted">
          {t("Опитування, підбір, нагадування й календар безкоштовні. Платні лише послуги нижче.")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PAID_OFFERS.map((offer) => {
          const Icon = ICONS[offer.id];
          const bookable = offer.available && consultationServiceId;
          return (
            <Card as="article" className="flex flex-col gap-3" key={offer.id}>
              <div className="flex items-center justify-between">
                <Icon className="size-5 text-brand" />
                {offer.available ? <Badge tone="success">{t("Доступно")}</Badge> : <Badge>{t("Скоро")}</Badge>}
              </div>
              <h3 className="font-semibold">{t(offer.title)}</h3>
              <p className="flex-1 text-sm text-muted">{t(offer.description)}</p>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">{t(offer.price)}</span>
                {bookable ? (
                  <Link href={`/dashboard/book?service=${consultationServiceId}`} className="btn-outline">
                    {t("Записатись")}</Link>
                ) : (
                  <span className="text-xs text-muted">{t("Після консультації")}</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export default PaidOffersComponent;
