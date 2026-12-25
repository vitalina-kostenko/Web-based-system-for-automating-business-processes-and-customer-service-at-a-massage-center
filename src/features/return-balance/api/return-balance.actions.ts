"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notify } from "@/entities/notification";
import { returnBalance } from "@/features/return-balance/api/return-balance.service";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

const schema = z.object({
  userId: z.string().min(1).max(100),
  expected: z.number().int().positive(),
  paid: z.number().int().min(0),
  method: z.enum(["cash", "transfer"]),
});

export async function returnBalanceAction(input: z.infer<typeof schema>): Promise<ActionResult> {
  const admin = await requireAdmin();
  const limit = await rateLimit(`return-balance:${admin.id}`, 30, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter an amount from 0 to the wallet balance" };
  const { userId, expected, paid } = parsed.data;
  const result = await returnBalance(admin, parsed.data);
  if (!result.ok) return result;

  await notify(userId, "Your wallet balance was closed", "The centre closed your wallet balance at your request. If you did not ask for this, write to us.", {
    link: "/dashboard/wallet",
    linkLabel: "Open wallet",
    rows: [
      { label: "Returned to you", value: `${paid} ₴` },
      { label: "Written off", value: `${expected - paid} ₴` },
    ],
  }).catch((error) => console.error("[return-balance] notification failed", error));

  revalidatePath("/dashboard", "layout");

  return { ok: true };
}
