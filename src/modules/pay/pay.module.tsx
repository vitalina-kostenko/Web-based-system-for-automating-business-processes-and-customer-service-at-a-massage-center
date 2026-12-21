import type { FC } from "react";
import { notFound } from "next/navigation";
import { getPayment } from "@/entities/payment";
import { MockCheckoutComponent } from "@/modules/pay/elements/mock-checkout";
import { requireUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { TITLES } from "@/modules/pay/pay.constants";

// interface
interface IProps { id: string }

// module
const PayModule: FC<Readonly<IProps>> = async (props) => {
  const { id } = props;
  const t = await getT();
  const user = await requireUser();
  const payment = await getPayment(id);
  if (!payment || payment.userId !== user.id) notFound();

  if (payment.status !== "pending") {
    // return
    return <Card as="p" className="mx-auto max-w-md text-center text-sm text-muted">{t("This payment has already been processed.")}</Card>;
  }

  // return
  return (
    <div className="space-y-6 py-6">
      <h1 className="page-title text-center">{t("Payment")}</h1>
      <MockCheckoutComponent paymentId={payment.id} amountLabel={formatPrice(payment.amount)} title={t(TITLES[payment.purpose])} />
    </div>
  );
};

export default PayModule;
