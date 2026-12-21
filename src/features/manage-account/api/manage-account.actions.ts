"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { translate } from "@/shared/i18n/translate.util";
import { auth } from "@/shared/services/auth/auth.config";
import { requireUser } from "@/shared/services/auth/session.service";
import { audit } from "@/entities/audit";
import { sendMail } from "@/shared/services/mail/mail.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import type { ActionResult } from "@/shared/interfaces";

function messageOf(error: unknown, fallback: string) {
  const message = (error as { body?: { message?: string }; message?: string })?.body?.message ?? (error as Error)?.message;
  if (message && /invalid password/i.test(message)) return "Wrong password";

  return message || fallback;
}

async function checkPassword(password: string) {
  await auth.api.verifyPassword({ body: { password }, headers: await headers() });
}

const emailSchema = z.object({ newEmail: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

export async function changeEmailAction(input: z.infer<typeof emailSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const limit = await rateLimit(`account:${user.id}`, 5, 300);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid address and password" };
  if (parsed.data.newEmail === user.email) return { ok: false, error: "This is your current address" };

  try {
    await checkPassword(parsed.data.password);
    await auth.api.changeEmail({ body: { newEmail: parsed.data.newEmail }, headers: await headers() });
  } catch (error) {
    return { ok: false, error: messageOf(error, "Could not change the address") };
  }

  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (session?.user.email !== parsed.data.newEmail) return { ok: false, error: "This address cannot be used" };
  await audit(user, "account.email_change", { type: "user", id: user.id }, { from: user.email, to: parsed.data.newEmail });

  await sendMail({
    to: user.email,
    subject: "Calma account email changed",
    text: `Your account address was changed to ${parsed.data.newEmail}. If this was not you, contact the centre's administrator.`,
  });

  return { ok: true };
}

const deleteSchema = z.object({ password: z.string().min(1), confirm: z.string().transform((v) => v.trim().toUpperCase()).pipe(z.enum(["DELETE", translate("uk", "DELETE"), translate("ru", "DELETE")])) });

export async function deleteAccountAction(input: { password: string; confirm: string }): Promise<ActionResult> {
  const user = await requireUser();
  const limit = await rateLimit(`account:${user.id}`, 5, 300);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  if (user.role === "admin") return { ok: false, error: "The centre owner's account cannot be deleted from the dashboard" };
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter your password and the word DELETE" };

  try {
    await auth.api.deleteUser({ body: { password: parsed.data.password }, headers: await headers() });
  } catch (error) {
    return { ok: false, error: messageOf(error, "Could not delete the account") };
  }

  return { ok: true };
}
