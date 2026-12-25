import type { FC } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBoughtCertificate } from "@/entities/certificate";
import { CardActionsComponent } from "@/modules/certificate-details/elements/card-actions";
import { GiftCardComponent } from "@/shared/components/gift-card";
import { appUrl } from "@/shared/services/notify/app-url.util";
import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { id: string }

// module
const CertificateDetailsModule: FC<Readonly<IProps>> = async (props) => {
  const { id } = props;
  const t = await getT();
  const user = await requireUser();
  const item = await getBoughtCertificate(id, user.id);
  if (!item || item.status !== "active") notFound();
  const site = appUrl().replace(/^https?:\/\//, "");
  const text = [t("A Calma gift certificate for {amount} ₴", { amount: item.amount }), `${t("Certificate code")}: ${item.code}`, `${t("Activate it on the site, section Certificates")}: ${appUrl()}`].join("\n");

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Gift card")}</PageTitle>
      <div className="mx-auto max-w-xl space-y-5">
        <div className="print-area space-y-4">
          <GiftCardComponent design={item.design} amount={item.amount} recipient={item.recipient} message={item.message} code={item.code} />
          <p className="text-center text-sm text-muted">{t("How to use: sign up at {site}, open Certificates and enter the code. The money will appear in the wallet.", { site })}</p>
        </div>
        <CardActionsComponent text={text} />
        <p className="text-center text-sm text-muted">{t("Whoever enters the code first gets the money, so give it only to the person the gift is for.")}</p>
        <p className="text-center"><Link href="/dashboard/certificates" className="text-sm font-medium text-brand">{t("All certificates")}</Link></p>
      </div>
    </div>
  );
};

export default CertificateDetailsModule;
