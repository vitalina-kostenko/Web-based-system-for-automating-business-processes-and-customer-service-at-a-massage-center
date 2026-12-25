import { randomUUID } from "node:crypto";
import { and, desc, eq, gt, ilike, ne, or, sql } from "drizzle-orm";
import { db, user, walletTransactions, type DbExecutor } from "@/shared/models";
import type { ActionResult, IWalletRemainder } from "@/shared/interfaces";

// interface
export type WalletKind = (typeof walletTransactions.$inferInsert)["kind"];
interface IEntry { userId: string; amount: number; kind: WalletKind; description: string; appointmentId?: string }

export async function getBalance(userId: string, executor: DbExecutor = db) {
  const [row] = await executor
    .select({ total: sql<string>`coalesce(sum(${walletTransactions.amount}), 0)` })
    .from(walletTransactions)
    .where(eq(walletTransactions.userId, userId));

  return Number(row?.total ?? 0);
}

export async function listTransactions(userId: string, limit = 30) {
  return db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.userId, userId))
    .orderBy(desc(walletTransactions.createdAt))
    .limit(limit);
}

export async function lockWallet(tx: DbExecutor, userId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"wallet:" + userId}))`);
}

export async function addEntry(tx: DbExecutor, entry: IEntry) {
  await tx.insert(walletTransactions).values({ id: randomUUID(), ...entry });
}

export async function chargeWallet(
  tx: DbExecutor,
  entry: Omit<IEntry, "amount"> & { amount: number; allowNegative?: boolean },
): Promise<ActionResult> {
  if (entry.amount <= 0) return { ok: true };
  await lockWallet(tx, entry.userId);
  const balance = await getBalance(entry.userId, tx);

  if (!entry.allowNegative && balance < entry.amount) {
    return { ok: false, error: `Not enough funds in the wallet: ${balance} ₴ of ${entry.amount} ₴` };
  }

  const { allowNegative: _allow, ...rest } = entry;
  void _allow;
  await addEntry(tx, { ...rest, amount: -entry.amount });

  return { ok: true };
}

export async function listRemainders(exceptId: string, search = "", limit = 6): Promise<{ items: IWalletRemainder[]; total: number }> {
  const balance = sql<string>`sum(${walletTransactions.amount})`;
  const bonus = sql<string>`coalesce(sum(${walletTransactions.amount}) filter (where ${walletTransactions.kind} = 'bonus'), 0)`;
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;

  const rows = await db
    .select({ userId: user.id, name: user.name, email: user.email, balance, bonus, total: sql<string>`count(*) over ()` })
    .from(walletTransactions)
    .innerJoin(user, eq(user.id, walletTransactions.userId))
    .where(and(ne(user.id, exceptId), search ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined))
    .groupBy(user.id, user.name, user.email)
    .having(gt(balance, "0"))
    .orderBy(user.name, user.id)
    .limit(limit);

  return {
    items: rows.map((row) => ({ userId: row.userId, name: row.name, email: row.email, balance: Number(row.balance), bonus: Math.min(Number(row.balance), Number(row.bonus)) })),
    total: Number(rows[0]?.total ?? 0),
  };
}
