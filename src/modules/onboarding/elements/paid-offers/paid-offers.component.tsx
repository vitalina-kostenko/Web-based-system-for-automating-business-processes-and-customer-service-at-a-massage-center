import type { FC } from "react";
import Link from "next/link";
import { PAID_OFFERS } from "@/shared/constants/wellness.constants";
import { Badge, Card } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { ICONS } from "@/modules/onboarding/elements/paid-offers/paid-offers.constants";

// interface
interface IProps { consultationServiceId?: string }

// component
const PaidOffersComponent: FC<Readonly<IProps>> = async (props) => {
  const { consultationServiceId } = props;
  const t = await getT();

  // return
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-semibold">{t("Personal support")}</h2>
        <p className="text-sm text-muted">
          {t("The quiz, matching, reminders and calendar are free. Only the services below are paid.")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PAID_OFFERS.map((offer) => {
          const Icon = ICONS[offer.id];
          const bookable = offer.available && consultationServiceId;

          return (
            <Card as="article" className="flex flex-col gap-3" key={offer.id}>
              <div className="flex items-center justify-between">
                <Icon className="size-5 text-brand" />
                {offer.available ? <Badge tone="success">{t("Available")}</Badge> : <Badge>{t("Soon")}</Badge>}
              </div>
              <h3 className="font-semibold">{t(offer.title)}</h3>
              <p className="flex-1 text-sm text-muted">{t(offer.description)}</p>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">{t(offer.price)}</span>
                {bookable ? (
                  <Link href={`/dashboard/book?service=${consultationServiceId}`} className="btn-outline">
                    {t("Book now")}</Link>
                ) : (
                  <span className="text-xs text-muted">{t("After a consultation")}</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
};

export default PaidOffersComponent;
