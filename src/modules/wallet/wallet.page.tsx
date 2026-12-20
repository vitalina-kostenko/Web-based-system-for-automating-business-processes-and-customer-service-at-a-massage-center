import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Package, Wallet } from "lucide-react";
import { listClientPackages } from "@/entities/package";
import { getBalance, listTransactions } from "@/entities/wallet";
import { CancelPackageButton, TopUpForm } from "@/features/purchase";
import { requireUser } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";
import { EmptyState } from "@/shared/components";

// component
export async function WalletPage() {
  const t = await getT();
  const locale = await getLocale();
  const user = await requireUser();
  const [balance, transactions, packs] = await Promise.all([
    getBalance(user.id),
    listTransactions(user.id),
    listClientPackages(user.id),
  ]);
  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Гаманець і пакети")}</PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <Card as="section" className={cn("flex items-center gap-4", balance < 0 ? "border-danger/40" : "bg-soft")}>
            <Wallet className="size-8 text-brand" />
            <div>
              <p className="text-sm text-muted">{t("Баланс")}</p>
              <p className={cn("text-3xl font-semibold", balance < 0 && "text-danger")}>{formatPrice(balance)}</p>
              {balance < 0 && <p className="text-sm text-danger">{t("Заборгованість за неявку. Поповніть гаманець.")}</p>}
            </div>
          </Card>
          <TopUpForm />
        </div>
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t("Мої пакети")}</h2>
              <Link href="/dashboard/packages" className="text-sm font-medium text-brand">
                {t("Обрати пакет")}</Link>
            </div>
            {packs.length === 0 && <EmptyState>{t("Активних пакетів немає.")}</EmptyState>}
            {packs.map((pack) => (
              <Card className="space-y-2" key={pack.id}>
                <p className="flex items-center gap-2 font-medium">
                  <Package className="size-4 text-brand" /> {t(pack.name)}
                </p>
                <p className="text-xs text-muted">{t("Діє до")}{" "}{pack.expiresAt.toLocaleDateString(localeTags[locale])}</p>
                {pack.credits.map((credit) => (
                  <div key={credit.serviceId} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{t(credit.serviceName)}</span>
                      <span className="text-muted">
                        {credit.total - credit.used} {t("з")}{" "}{credit.total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-soft">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${((credit.total - credit.used) / credit.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
                <CancelPackageButton
                  clientPackageId={pack.id}
                  refund={pack.refund}
                  used={pack.credits.reduce((sum, c) => sum + c.used, 0)}
                  total={pack.credits.reduce((sum, c) => sum + c.total, 0)}
                />
              </Card>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">{t("Історія операцій")}</h2>
            {transactions.length === 0 && <EmptyState>{t("Операцій ще не було.")}</EmptyState>}
            {transactions.length > 0 && (
              <Card as="ul" className="divide-y divide-border p-0">
                {transactions.map((tx) => (
                  <li key={tx.id} className="flex items-center gap-3 px-5 py-3">
                    {tx.amount >= 0 ? <ArrowDownLeft className="size-4 text-brand" /> : <ArrowUpRight className="size-4 text-muted" />}
                    <span className="flex-1">
                      <span className="block text-sm">{t(tx.description)}</span>
                      <span className="block text-xs text-muted">{formatDateTime(tx.createdAt, localeTags[locale])}</span>
                    </span>
                    <span className={cn("font-medium", tx.amount >= 0 ? "text-brand" : tx.kind === "penalty" && "text-danger")}>
                      {tx.amount >= 0 ? "+" : "−"}
                      {formatPrice(Math.abs(tx.amount))}
                    </span>
                  </li>
                ))}
              </Card>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
