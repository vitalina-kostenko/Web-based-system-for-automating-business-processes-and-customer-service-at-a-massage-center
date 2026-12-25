import type { FC } from "react";
import { Search } from "lucide-react";
import { ReturnBalanceComponent } from "@/modules/admin-clients/elements/return-balance";
import { Card } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { formatPrice } from "@/shared/utils/format.util";
import type { Filters } from "@/shared/utils/filters.util";
import type { IWalletRemainder } from "@/shared/interfaces";

// interface
interface IProps { items: IWalletRemainder[]; total: number; search: string; filters: Filters }

// component
const WalletRemaindersComponent: FC<Readonly<IProps>> = async (props) => {
  const { items, total, search, filters } = props;
  const t = await getT();

  // return
  return (
    <Card as="section" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="font-semibold">{t("Money left in wallets")}</h2>
          <p className="text-sm text-muted">
            {t("Return the remainder when a client asks for it, for example before deleting the account. Hand over the money first, then record it here.")}
          </p>
        </div>
        <form className="flex w-full gap-2 sm:w-auto" role="search" aria-label={t("Money left in wallets")}>
          {Object.entries(filters).map(([name, value]) => name !== "wallet" && <input key={name} type="hidden" name={name} value={value} />)}
          <input className="input sm:w-64" type="search" name="wallet" defaultValue={search} maxLength={100} placeholder={t("Client name or email")} aria-label={t("Client name or email")} />
          <button type="submit" className="btn-outline px-4" aria-label={t("Find")}>
            <Search className="size-4" />
          </button>
        </form>
      </div>
      {items.length === 0 && <p className="text-sm text-muted">{search ? t("No client with money in the wallet was found.") : t("All wallets are empty.")}</p>}
      {items.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {items.map((item) => (
            <li key={item.userId} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="truncate text-xs text-muted">{item.email}</p>
              </div>
              <p className="text-right font-medium tabular-nums">{formatPrice(item.balance)}</p>
              <ReturnBalanceComponent key={item.balance} userId={item.userId} balance={item.balance} bonus={item.bonus} />
            </li>
          ))}
        </ul>
      )}
      {total > items.length && <p className="text-xs text-muted">{t("Shown {shown} of {total}. Use the search to find the others.", { shown: items.length, total })}</p>}
    </Card>
  );
};

export default WalletRemaindersComponent;
