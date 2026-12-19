import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CircleCheck, Package, Wallet } from "lucide-react";
import { listClientPackages } from "@/entities/package";
import { getBalance, listTransactions } from "@/entities/wallet";
import { TopUpForm } from "@/features/purchase";
import { requireUser } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";

// interface
type WalletPageProps = { paid?: boolean; failed?: string };

// component
export async function WalletPage({ paid, failed }: WalletPageProps) {
  const user = await requireUser();
  const [balance, transactions, packs] = await Promise.all([
    getBalance(user.id),
    listTransactions(user.id),
    listClientPackages(user.id),
  ]);
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">Гаманець і пакети</h1>
      {paid && (
        <p className="flex items-center gap-2 rounded-xl bg-brand/10 p-3 text-sm text-brand">
          <CircleCheck className="size-4" /> Оплату зараховано
        </p>
      )}
      {failed && (
        <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
          {failed === "failed" ? "Банк відхилив платіж. Спробуйте ще раз." : "Оплату скасовано."}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <section className={cn("card flex items-center gap-4", balance < 0 ? "border-danger/40" : "bg-soft")}>
            <Wallet className="size-8 text-brand" />
            <div>
              <p className="text-sm text-muted">Баланс</p>
              <p className={cn("text-3xl font-semibold", balance < 0 && "text-danger")}>{formatPrice(balance)}</p>
              {balance < 0 && <p className="text-sm text-danger">Заборгованість за неявку. Поповніть гаманець.</p>}
            </div>
          </section>
          <TopUpForm />
        </div>
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Мої пакети</h2>
              <Link href="/dashboard/packages" className="text-sm font-medium text-brand">
                Обрати пакет
              </Link>
            </div>
            {packs.length === 0 && <p className="card text-sm text-muted">Активних пакетів немає.</p>}
            {packs.map((pack) => (
              <div key={pack.id} className="card space-y-2">
                <p className="flex items-center gap-2 font-medium">
                  <Package className="size-4 text-brand" /> {pack.name}
                </p>
                <p className="text-xs text-muted">Діє до {pack.expiresAt.toLocaleDateString("uk-UA")}</p>
                {pack.credits.map((credit) => (
                  <div key={credit.serviceId} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{credit.serviceName}</span>
                      <span className="text-muted">
                        {credit.total - credit.used} з {credit.total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-soft">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${((credit.total - credit.used) / credit.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">Історія операцій</h2>
            {transactions.length === 0 && <p className="card text-sm text-muted">Операцій ще не було.</p>}
            {transactions.length > 0 && (
              <ul className="card divide-y divide-border p-0">
                {transactions.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    {t.amount >= 0 ? <ArrowDownLeft className="size-4 text-brand" /> : <ArrowUpRight className="size-4 text-muted" />}
                    <span className="flex-1">
                      <span className="block text-sm">{t.description}</span>
                      <span className="block text-xs text-muted">{formatDateTime(t.createdAt)}</span>
                    </span>
                    <span className={cn("font-medium", t.amount >= 0 ? "text-brand" : t.kind === "penalty" && "text-danger")}>
                      {t.amount >= 0 ? "+" : "−"}
                      {formatPrice(Math.abs(t.amount))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
