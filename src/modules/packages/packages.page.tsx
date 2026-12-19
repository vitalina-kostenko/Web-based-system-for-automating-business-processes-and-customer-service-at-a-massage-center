import { listPackages } from "@/entities/package";
import { getBalance } from "@/entities/wallet";
import { requireUser } from "@/shared/services/auth/session.service";
import { formatPrice } from "@/shared/utils/format.util";
import { PackageCard } from "@/widgets/package-card";

// component
export async function PackagesPage() {
  const user = await requireUser();
  const [packages, balance] = await Promise.all([listPackages(), getBalance(user.id)]);
  const best = Math.max(0, ...packages.map((p) => p.savings.percent));
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Пакети процедур</h1>
          <p className="text-sm text-muted">
            Курс дає кращий результат, ніж разові візити, і коштує до {best}% дешевше. Підтримка в чаті вже входить.
          </p>
        </div>
        <p className="text-sm text-muted">У гаманці: {formatPrice(balance)}</p>
      </div>
      <div className="grid gap-6 pt-3 md:grid-cols-2 xl:grid-cols-3">
        {packages.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} walletBalance={balance} />
        ))}
      </div>
    </div>
  );
}
