import type { PackageView } from "@/entities/package";
import { PackageCardComponent } from "@/features/purchase";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { packages: PackageView[] }

// component
async function PackagesSectionComponent({ packages }: IProps) {
  const t = await getT();
  if (!packages.length) return null;
  const best = Math.max(...packages.map((p) => p.savings.percent));
  // return
  return (
    <section id="packages" className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-2 text-center">
        <p className="text-sm font-medium text-brand">{t("Пакети процедур")}</p>
        <h2 className="page-title">{t("Курсом вигідніше: до −")}{best}%</h2>
        <p className="text-muted">
          {t("Результат масажу накопичується. Пакет дає регулярність, підтримку в чаті та план від майстра, а скасований сеанс просто повертається в пакет.")}</p>
      </div>
      <div className="grid gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3">
        {packages.slice(0, 3).map((pkg) => (
          <PackageCardComponent key={pkg.id} pkg={pkg} buyable={false} />
        ))}
      </div>
    </section>
  );
}

export default PackagesSectionComponent;
