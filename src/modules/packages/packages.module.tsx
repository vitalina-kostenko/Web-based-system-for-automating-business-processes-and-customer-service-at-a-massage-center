import { listPackages } from "@/entities/package";
import { getBalance } from "@/entities/wallet";
import { requireUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { PackageCardComponent } from "@/features/purchase/ui/package-card";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// module
const PackagesModule = async () => {
  const t = await getT();
  const user = await requireUser();
  const [packages, balance] = await Promise.all([listPackages(), getBalance(user.id)]);
  const best = Math.max(0, ...packages.map((p) => p.savings.percent));

  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <PageTitle>{t("Treatment packages")}</PageTitle>
          <p className="text-sm text-muted">
            {t("A course gives a better result than one-off visits and costs up to")}{" "}{best}{t("% less. Chat support is already included.")}</p>
        </div>
        <p className="text-sm text-muted">{t("In your wallet:")}{" "}{formatPrice(balance)}</p>
      </div>
      <h2 className="sr-only">{t("Choose a package")}</h2>
      <div className="grid gap-6 pt-3 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((pkg) => (
          <PackageCardComponent key={pkg.id} pkg={pkg} walletBalance={balance} />
        ))}
      </div>
    </div>
  );
};

export default PackagesModule;
