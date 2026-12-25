import Link from "next/link";
import { listBoughtCertificates } from "@/entities/certificate";
import { BuyCertificateComponent } from "@/modules/certificates/elements/buy-certificate";
import { RedeemCertificateComponent } from "@/modules/certificates/elements/redeem-certificate";
import { requireUser } from "@/shared/services/auth/session.service";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { Badge, Card, PageTitle } from "@/shared/ui";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { formatPrice } from "@/shared/utils/format.util";

// module
const CertificatesModule = async () => {
  const t = await getT();
  const locale = await getLocale();
  const user = await requireUser();
  const bought = await listBoughtCertificates(user.id);

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Gift certificates")}</PageTitle>
      <RedeemCertificateComponent />
      <BuyCertificateComponent />
      <section className="space-y-3">
        <h2 className="font-semibold">{t("Certificates you bought")}</h2>
        {bought.length === 0 && <EmptyStateComponent>{t("You have not bought certificates yet.")}</EmptyStateComponent>}
        {bought.length > 0 && (
          <Card as="ul" className="divide-y divide-border p-0">
            {bought.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-sm">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block font-medium">{formatPrice(item.amount)}{item.recipient && ` · ${item.recipient}`}</span>
                  <span className="block text-muted">{item.createdAt.toLocaleDateString(LOCALE_TAGS[locale])}</span>
                </span>
                <Badge tone={item.status === "active" ? "success" : "neutral"}>{t(item.status === "active" ? "Not activated yet" : "Activated")}</Badge>
                {item.status === "active" && <Link href={`/dashboard/certificates/${item.id}`} className="btn-outline btn-sm">{t("Open the card")}</Link>}
              </li>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
};

export default CertificatesModule;
