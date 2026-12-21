import type { FC } from "react";
import type { PackageView } from "@/entities/package";
import { PackageCardComponent } from "@/features/purchase/ui/package-card";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { packages: PackageView[] }

// component
const PackagesSectionComponent: FC<Readonly<IProps>> = async (props) => {
  const { packages } = props;
  const t = await getT();
  if (!packages.length) return null;
  const best = Math.max(...packages.map((p) => p.savings.percent));

  // return
  return (
    <section id="packages" className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-2 text-center">
        <p className="text-sm font-medium text-brand">{t("Treatment packages")}</p>
        <h2 className="page-title">{t("A course is a better deal: up to −")}{best}%</h2>
        <p className="text-muted">
          {t("The result of a massage accumulates. A package gives regularity, chat support and a plan from the master, and a cancelled session simply returns to the package.")}</p>
      </div>
      <div className="grid gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3">
        {packages.slice(0, 3).map((pkg) => (
          <PackageCardComponent key={pkg.id} pkg={pkg} buyable={false} />
        ))}
      </div>
    </section>
  );
};

export default PackagesSectionComponent;
