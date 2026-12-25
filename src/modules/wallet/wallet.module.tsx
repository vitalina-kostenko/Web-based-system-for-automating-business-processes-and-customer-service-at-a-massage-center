import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Package, Wallet } from "lucide-react";
import { listClientPackages } from "@/entities/package";
import { getBalance, listTransactions } from "@/entities/wallet";
import { CancelPackageButtonComponent } from "@/modules/wallet/elements/cancel-package";
import { TopUpFormComponent } from "@/modules/wallet/elements/topup-form";
import { getReferralCode, getReferralStats } from "@/entities/referral";
import { InviteFriendComponent } from "@/modules/wallet/elements/invite-friend";
import { appUrl } from "@/shared/services/notify/app-url.util";
import { requireUser } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { formatDateTime, formatPrice } from "@/shared/utils/format.util";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { Card, PageTitle } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components/empty-state";

// module
const WalletModule = async () => {
  const t = await getT();
  const locale = await getLocale();
  const user = await requireUser();

  const [balance, transactions, packs, code, referral] = await Promise.all([
    getBalance(user.id),
    listTransactions(user.id),
    listClientPackages(user.id),
    getReferralCode(user.id),
    getReferralStats(user.id),
  ]);

  // return
  return (
    <div className="space-y-6">
      <PageTitle>{t("Wallet and packages")}</PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <Card as="section" className={cn("flex items-center gap-4", balance < 0 ? "border-danger/40" : "bg-soft")}>
            <Wallet className="size-8 text-brand" />
            <div>
              <p className="text-sm text-muted">{t("Balance")}</p>
              <p className={cn("text-3xl font-semibold", balance < 0 && "text-danger")}>{formatPrice(balance)}</p>
              {balance < 0 && <p className="text-sm text-danger">{t("Debt for a no-show. Top up your wallet.")}</p>}
            </div>
          </Card>
          <TopUpFormComponent />
          {code && <InviteFriendComponent link={`${appUrl()}/sign-up?ref=${code}`} invited={referral.invited} rewarded={referral.rewarded} />}
        </div>
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t("My packages")}</h2>
              <Link href="/dashboard/packages" className="text-sm font-medium text-brand">
                {t("Choose a package")}</Link>
            </div>
            {packs.length === 0 && <EmptyStateComponent>{t("No active packages.")}</EmptyStateComponent>}
            {packs.map((pack) => (
              <Card className="space-y-2" key={pack.id}>
                <p className="flex items-center gap-2 font-medium">
                  <Package className="size-4 text-brand" /> {t(pack.name)}
                </p>
                <p className="text-xs text-muted">{t("Valid until")}{" "}{pack.expiresAt.toLocaleDateString(LOCALE_TAGS[locale])}</p>
                {pack.credits.map((credit) => (
                  <div key={credit.serviceId} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{t(credit.serviceName)}</span>
                      <span className="text-muted">
                        {credit.total - credit.used} {t("of")}{" "}{credit.total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-soft">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${((credit.total - credit.used) / credit.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
                <CancelPackageButtonComponent
                  clientPackageId={pack.id}
                  refund={pack.refund}
                  used={pack.credits.reduce((sum, c) => sum + c.used, 0)}
                  total={pack.credits.reduce((sum, c) => sum + c.total, 0)}
                />
              </Card>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">{t("Transaction history")}</h2>
            {transactions.length === 0 && <EmptyStateComponent>{t("No transactions yet.")}</EmptyStateComponent>}
            {transactions.length > 0 && (
              <Card as="ul" className="divide-y divide-border p-0">
                {transactions.map((tx) => (
                  <li key={tx.id} className="flex items-center gap-3 px-5 py-3">
                    {tx.amount >= 0 ? <ArrowDownLeft className="size-4 text-brand" /> : <ArrowUpRight className="size-4 text-muted" />}
                    <span className="flex-1">
                      <span className="block text-sm">{t(tx.description)}</span>
                      <span className="block text-xs text-muted">{formatDateTime(tx.createdAt, LOCALE_TAGS[locale])}</span>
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
};

export default WalletModule;
