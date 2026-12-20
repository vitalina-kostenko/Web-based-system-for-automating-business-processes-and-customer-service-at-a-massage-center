import { notFound } from "next/navigation";
import { getPayment } from "@/entities/payment";
import { MockCheckout } from "@/features/checkout";
import { requireUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

const titles = {
  topup: "Поповнення гаманця",
  appointment: "Оплата запису",
  package: "Покупка пакета",
  support: "Підтримка на 30 днів",
  order: "Замовлення в магазині",
};

// component
export async function PayPage({ id }: { id: string }) {
  const t = await getT();
  const user = await requireUser();
  const payment = await getPayment(id);
  if (!payment || payment.userId !== user.id) notFound();
  if (payment.status !== "pending") {
    // return
    return <Card as="p" className="mx-auto max-w-md text-center text-sm text-muted">{t("Цей платіж уже оброблено.")}</Card>;
  }
  // return
  return (
    <div className="space-y-6 py-6">
      <h1 className="page-title text-center">{t("Оплата")}</h1>
      <MockCheckout paymentId={payment.id} amountLabel={formatPrice(payment.amount)} title={t(titles[payment.purpose])} />
    </div>
  );
}
