import type { FC } from "react";
import { RateFormComponent } from "@/modules/admin-reports/elements/rate-form";
import { PAYROLL_COLUMNS } from "@/modules/admin-reports/elements/payroll-table/payroll-table.constants";
import { TableHead } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { formatPrice } from "@/shared/utils/format.util";

// interface
interface IRow { masterId: string; name: string; visits: number; revenue: number; base: number; pay: number; percent: number | null }

interface IProps { month: string; rows: IRow[] }

// component
const PayrollTableComponent: FC<Readonly<IProps>> = async (props) => {
  const { month, rows } = props;
  const t = await getT();
  const missing = rows.some((row) => row.percent === null && row.visits > 0);
  const total = rows.reduce((sum, row) => ({ visits: sum.visits + row.visits, revenue: sum.revenue + row.revenue, base: sum.base + row.base, pay: sum.pay + row.pay }), { visits: 0, revenue: 0, base: 0, pay: 0 });

  // return
  return (
    <div className="space-y-3">
      {missing && <p className="rounded-xl bg-warn/10 p-3 text-sm text-warn">{t("Some masters have no percentage yet, so their pay is shown as 0. Set it in the table.")}</p>}
      <div className="-mx-5 overflow-x-auto sm:-mx-6" role="region" tabIndex={0} aria-label={t("Pay of masters")}>
        <table className="w-full min-w-[720px] text-sm">
          <TableHead columns={PAYROLL_COLUMNS.map((column) => ({ ...column, label: t(column.label) }))} />
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.masterId}>
                <td className="px-4 py-2.5 font-medium">{t(row.name)}</td>
                <td className="px-4 py-2.5 tabular-nums">{row.visits}</td>
                <td className="px-4 py-2.5 tabular-nums">{formatPrice(row.revenue)}</td>
                <td className="px-4 py-2.5 tabular-nums">{formatPrice(row.base)}</td>
                <td className="px-4 py-2.5">
                  <RateFormComponent key={`${month}-${row.percent}`} masterId={row.masterId} month={month} percent={row.percent} />
                </td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums">{formatPrice(row.pay)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border bg-soft font-semibold">
            <tr>
              <td className="px-4 py-3">{t("Total")}</td>
              <td className="px-4 py-3 tabular-nums">{total.visits}</td>
              <td className="px-4 py-3 tabular-nums">{formatPrice(total.revenue)}</td>
              <td className="px-4 py-3 tabular-nums">{formatPrice(total.base)}</td>
              <td />
              <td className="px-4 py-3 text-right tabular-nums">{formatPrice(total.pay)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default PayrollTableComponent;
