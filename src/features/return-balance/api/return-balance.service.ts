import { eq } from "drizzle-orm";
import { addEntry, getBalance, lockWallet } from "@/entities/wallet";
import { audit, type AuditActor } from "@/shared/services/audit/audit.service";
import { db, user } from "@/shared/models";
import type { ActionResult } from "@/shared/interfaces";

// interface
export type PayoutMethod = "cash" | "transfer";
interface IReturn { userId: string; expected: number; paid: number; method: PayoutMethod }

export async function returnBalance(admin: NonNullable<AuditActor>, input: IReturn): Promise<ActionResult> {
  const { userId, expected, paid, method } = input;
  if (userId === admin.id) return { ok: false, error: "You cannot return your own balance" };

  return db.transaction(async (tx) => {
    await lockWallet(tx, userId);
    const [client] = await tx.select({ id: user.id }).from(user).where(eq(user.id, userId));
    if (!client) return { ok: false, error: "Client not found" };
    const balance = await getBalance(userId, tx);
    if (balance <= 0) return { ok: false, error: "There is no money in this wallet" };
    if (balance !== expected) return { ok: false, error: "The balance has just changed. Refresh the page and check the amount." };
    if (!Number.isInteger(paid) || paid < 0 || paid > balance) return { ok: false, error: "Enter an amount from 0 to the wallet balance" };
    const writtenOff = balance - paid;

    if (paid > 0) await addEntry(tx, { userId, amount: -paid, kind: "payout", description: "Balance returned by the centre" });
    if (writtenOff > 0) await addEntry(tx, { userId, amount: -writtenOff, kind: "writeoff", description: "Remainder written off" });

    await audit(admin, "wallet.returned", { type: "user", id: userId }, { balance, paid, writtenOff, method: paid > 0 ? method : "none" }, tx);

    return { ok: true };
  });
}
