import type { FC } from "react";
import { notFound } from "next/navigation";
import { getPayment, normalizeProvider } from "@/entities/payment";
import { closeIfExpired, PAYMENT_TITLES, syncPayment } from "@/features/checkout";
import { BankCheckoutComponent } from "@/modules/pay/elements/bank-checkout";
import { PaymentResultComponent } from "@/modules/pay/elements/payment-result";
import { TestCheckoutComponent } from "@/modules/pay/elements/test-checkout";
import { getT } from "@/shared/i18n/get-t.server";
import { requireUser } from "@/shared/services/auth/session.service";

// interface
interface IProps { id: string }

// utils
async function loadPayment(id: string, userId: string) {
  const payment = await getPayment(id);
  if (!payment || payment.userId !== userId) return null;
  if (payment.status !== "pending") return payment;
  if (!payment.pageUrl) return closeIfExpired(payment);

  return syncPayment(payment).catch((error: unknown) => {
    console.error("[payment] sync failed", payment.id, error);

    return payment;
  });
}

// module
const PayModule: FC<Readonly<IProps>> = async (props) => {
  const { id } = props;
  const t = await getT();
  const user = await requireUser();
  const payment = await loadPayment(id, user.id);
  if (!payment) notFound();
  const title = PAYMENT_TITLES[payment.purpose];

  // return
  return (
    <div className="space-y-6 py-6">
      <h1 className="page-title text-center">{t("Payment")}</h1>

      {payment.status !== "pending" && <PaymentResultComponent payment={payment} outcome={payment.status} title={title} />}

      {payment.status === "pending" && normalizeProvider(payment.provider) === "test" && (
        <TestCheckoutComponent paymentId={payment.id} title={title} amount={payment.amount} />
      )}

      {payment.status === "pending" && normalizeProvider(payment.provider) !== "test" && (
        <BankCheckoutComponent
          paymentId={payment.id}
          title={title}
          amount={payment.amount}
          opened={Boolean(payment.pageUrl)}
          failureReason={payment.failureReason}
        />
      )}
    </div>
  );
};

export default PayModule;
