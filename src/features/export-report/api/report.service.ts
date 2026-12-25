import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { listAppointments, PAYMENT_LABELS, STATUS_LABELS } from "@/entities/appointment";
import { buildPayroll, listCompletedVisits, listRates } from "@/entities/payroll";
import { db, giftCertificates, payments, user, walletTransactions } from "@/shared/models";
import { parseIso, todayIso } from "@/shared/utils/calendar-grid.util";
import { buildXlsx, columnName, type IXlsxSheet, type XlsxCell } from "@/shared/utils/xlsx.util";
import type { TFunction } from "@/shared/i18n";

// constant
export const REPORT_MAX_DAYS = 366;

// utils
export function readPeriod(from: string | null, to: string | null) {
  const last = parseIso(to);
  if (!parseIso(from) || !last || from! > to!) return null;
  if ((Date.parse(to!) - Date.parse(from!)) / 86_400_000 >= REPORT_MAX_DAYS) return null;

  return { from: from!, to: to!, start: new Date(`${from}T00:00:00`), end: new Date(last.year, last.monthIndex, last.day + 1) };
}

const timeOf = (date: Date) => date.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

function withTotals(head: string[], rows: XlsxCell[][], sums: number[], label: string): XlsxCell[][] {
  if (!rows.length) return [head];

  const total = head.map((_, x): XlsxCell => {
    if (x === 0) return label;
    if (!sums.includes(x)) return "";

    return { formula: `SUM(${columnName(x)}2:${columnName(x)}${rows.length + 1})`, value: rows.reduce((sum, row) => sum + Number(row[x]), 0) };
  });

  return [head, ...rows, total];
}

export async function buildReport(period: NonNullable<ReturnType<typeof readPeriod>>, t: TFunction) {
  const [all, completed, rates, returns, topups, gifts] = await Promise.all([
    listAppointments(),
    listCompletedVisits(period.start, period.end),
    listRates(),
    db
      .select({ createdAt: walletTransactions.createdAt, amount: walletTransactions.amount, kind: walletTransactions.kind, description: walletTransactions.description, name: user.name })
      .from(walletTransactions)
      .leftJoin(user, eq(user.id, walletTransactions.userId))
      .where(and(inArray(walletTransactions.kind, ["refund", "payout"]), gte(walletTransactions.createdAt, period.start), lt(walletTransactions.createdAt, period.end)))
      .orderBy(asc(walletTransactions.createdAt)),
    db
      .select({ amount: payments.amount })
      .from(payments)
      .where(and(eq(payments.status, "paid"), eq(payments.purpose, "topup"), gte(payments.paidAt, period.start), lt(payments.paidAt, period.end))),
    db
      .select({ amount: giftCertificates.amount })
      .from(giftCertificates)
      .innerJoin(payments, and(eq(payments.refId, giftCertificates.id), eq(payments.purpose, "certificate"), eq(payments.status, "paid")))
      .where(and(inArray(giftCertificates.status, ["active", "redeemed"]), gte(payments.paidAt, period.start), lt(payments.paidAt, period.end))),
  ]);

  const visits = all.filter((visit) => visit.startsAt >= period.start && visit.startsAt < period.end).reverse();
  const payroll = buildPayroll(completed, rates);
  const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + Math.abs(item.amount), 0);
  const count = (status: string) => visits.filter((visit) => visit.status === status).length;
  const revenue = payroll.reduce((total, row) => total + row.revenue, 0);
  const pay = payroll.reduce((total, row) => total + row.pay, 0);

  const summary: XlsxCell[][] = [
    [t("Indicator"), t("Value")],
    [t("Period"), `${period.from} - ${period.to}`],
    [t("Visits, total"), visits.length],
    [t("Completed visits"), count("completed")],
    [t("Cancelled visits"), count("cancelled")],
    [t("No-shows"), count("no_show")],
    [t("Income from completed visits, ₴"), revenue],
    [t("Pay of masters, ₴"), pay],
    [t("Left to the centre after pay, ₴"), revenue - pay],
    [t("Returned to wallets, ₴"), sum(returns.filter((row) => row.kind === "refund"))],
    [t("Paid out from wallets, ₴"), sum(returns.filter((row) => row.kind === "payout"))],
    [t("Wallet top-ups by card, ₴"), sum(topups)],
    [t("Gift certificates sold, ₴"), sum(gifts)],
  ];

  const sheets: IXlsxSheet[] = [
    { name: t("Summary"), widths: [40, 26], rows: summary, moneyColumns: [1] },
    {
      name: t("List of visits"),
      widths: [12, 8, 26, 30, 26, 14, 18, 12, 14],
      moneyColumns: [7, 8],
      totalRow: visits.length > 0,
      rows: withTotals(
        [t("Date"), t("Time"), t("Client"), t("Service"), t("Master"), t("Status"), t("Payment"), t("Price, ₴"), t("Income, ₴")],
        visits.map((visit) => [
          todayIso(visit.startsAt), timeOf(visit.startsAt), t(visit.clientName), t(visit.serviceName), t(visit.masterName),
          t(STATUS_LABELS[visit.status]), t(PAYMENT_LABELS[visit.paymentMethod]), visit.price, visit.status === "completed" ? visit.price : 0,
        ]),
        [8],
        t("Total"),
      ),
    },
    {
      name: t("Masters"),
      widths: [30, 12, 16, 18, 16],
      moneyColumns: [2, 3, 4],
      totalRow: payroll.length > 0,
      rows: withTotals([t("Master"), t("Visits"), t("Income, ₴"), t("Full price, ₴"), t("Pay, ₴")], payroll.map((row) => [t(row.name), row.visits, row.revenue, row.base, row.pay]), [1, 2, 3, 4], t("Total")),
    },
    {
      name: t("Returns"),
      widths: [12, 28, 52, 14],
      moneyColumns: [3],
      totalRow: returns.length > 0,
      rows: withTotals(
        [t("Date"), t("Client"), t("Reason"), t("Amount, ₴")],
        returns.map((row) => [todayIso(row.createdAt), t(row.name ?? "Deleted client"), t(row.description), Math.abs(row.amount)]),
        [3],
        t("Total"),
      ),
    },
  ];

  return buildXlsx(sheets);
}
