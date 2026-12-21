import type { FC } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { sessionsCount, type PackageView } from "@/entities/package";
import BuyButtonsComponent, { } from "@/features/purchase/ui/buy-buttons/buy-buttons.component";
import { cn } from "@/shared/utils/cn.util";
import { formatPrice } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
interface IProps { pkg: PackageView; walletBalance?: number; buyable?: boolean }

// component
const PackageCardComponent: FC<Readonly<IProps>> = async (props) => {
  const { pkg, walletBalance = 0, buyable = true } = props;
  const t = await getT();

  const perks = [
    t("{v1} treatments within {validDays} days", { v1: sessionsCount(pkg.items), validDays: pkg.validDays }),
    pkg.supportDays > 0 && t("Chat support for {supportDays} days", { supportDays: pkg.supportDays }),
    pkg.includesPlan && t("A personal plan from the master"),
    t("Cancellation without loss: the session returns to the package"),
  ].filter(Boolean) as string[];

  // return
  return (
    <Card as="article" className={cn("relative flex flex-col gap-4 transition hover:-translate-y-0.5 hover:shadow-md", pkg.highlight && "border-2 border-brand shadow-md")}>
      {pkg.highlight && (
        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-medium text-white dark:text-bg">
          <Sparkles className="size-3" /> {t("Most popular")}</span>
      )}
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">{t(pkg.name)}</h3>
        <p className="text-sm text-muted">{t(pkg.tagline)}</p>
      </div>
      <ul className="space-y-1 text-sm">
        {pkg.items.map((item) => (
          <li key={item.serviceId} className="flex justify-between gap-3">
            <span>{t(item.serviceName)}</span>
            <span className="shrink-0 whitespace-nowrap text-muted">× {item.quantity}</span>
          </li>
        ))}
      </ul>
      <ul className="flex-1 space-y-1.5 text-sm">
        {perks.map((perk) => (
          <li key={perk} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-brand" /> {t(perk)}
          </li>
        ))}
      </ul>
      <div className="space-y-1 border-t border-border pt-3">
        <div className="flex items-end justify-between">
          <span className="text-2xl font-semibold">{formatPrice(pkg.price)}</span>
          <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-sm font-medium text-brand">−{pkg.savings.percent}%</span>
        </div>
        <p className="text-sm text-muted">
          {t("Separately")}{" "}<s>{formatPrice(pkg.savings.regular)}</s>{t(", you save")}{" "}
          <span className="font-medium text-brand">{formatPrice(pkg.savings.saved)}</span>
        </p>
        <p className="text-xs text-muted">≈ {formatPrice(Math.round(pkg.price / sessionsCount(pkg.items)))} {t("per treatment")}</p>
      </div>
      {!buyable && (
        <Link href="/dashboard/packages" className={pkg.highlight ? "btn-primary" : "btn-outline"}>
          {t("Choose a package")}</Link>
      )}
      {buyable && <BuyButtonsComponent target={{ kind: "package", packageId: pkg.id }} walletBalance={walletBalance} price={pkg.price} />}
    </Card>
  );
};

export default PackageCardComponent;
