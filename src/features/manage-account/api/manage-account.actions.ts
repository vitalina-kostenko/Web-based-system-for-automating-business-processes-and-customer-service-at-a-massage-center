"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/shared/lib/auth/auth.config";
import { requireUser } from "@/shared/lib/auth/session.service";
import { audit } from "@/entities/audit";
import { sendMail } from "@/shared/lib/mail/mail.service";
import { limitMessage, rateLimit } from "@/shared/lib/rate-limit/rate-limit.service";

type Result = { ok: true } | { ok: false; error: string };

function messageOf(error: unknown, fallback: string) {
  const message = (error as { body?: { message?: string }; message?: string })?.body?.message ?? (error as Error)?.message;
  if (message && /invalid password/i.test(message)) return "Неправильний пароль";
  return message || fallback;
}

async function checkPassword(password: string) {
  await auth.api.verifyPassword({ body: { password }, headers: await headers() });
}

const emailSchema = z.object({ newEmail: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

/** Зміна email лише з підтвердженням поточного пароля. */
export async function changeEmailAction(input: z.infer<typeof emailSchema>): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`account:${user.id}`, 5, 300);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Введіть коректну адресу та пароль" };
  if (parsed.data.newEmail === user.email) return { ok: false, error: "Це ваша поточна адреса" };
  try {
    await checkPassword(parsed.data.password);
    await auth.api.changeEmail({ body: { newEmail: parsed.data.newEmail }, headers: await headers() });
  } catch (error) {
    return { ok: false, error: messageOf(error, "Не вдалося змінити адресу") };
  }
  // Better Auth не розкриває, чи адреса вже зайнята: перевіряємо, чи вона справді змінилась.
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (session?.user.email !== parsed.data.newEmail) return { ok: false, error: "Цю адресу використати не можна" };
  await audit(user, "account.email_change", { type: "user", id: user.id }, { from: user.email, to: parsed.data.newEmail });
  // Сповіщення на стару адресу: якщо зміну зробив зловмисник, власник дізнається.
  await sendMail({
    to: user.email,
    subject: "Email акаунта Calma змінено",
    text: `Адресу вашого акаунта змінено на ${parsed.data.newEmail}. Якщо це були не ви, зверніться до адміністратора центру.`,
  });
  return { ok: true };
}

const deleteSchema = z.object({ password: z.string().min(1), confirm: z.literal("ВИДАЛИТИ") });

/** Видалення акаунта: пароль + слово-підтвердження. Персональні дані стираються в auth.config. */
export async function deleteAccountAction(input: { password: string; confirm: string }): Promise<Result> {
  const user = await requireUser();
  const limit = await rateLimit(`account:${user.id}`, 5, 300);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };
  if (user.role === "admin") return { ok: false, error: "Акаунт власника центру не можна видалити з кабінету" };
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Введіть пароль і слово ВИДАЛИТИ" };
  try {
    await auth.api.deleteUser({ body: { password: parsed.data.password }, headers: await headers() });
  } catch (error) {
    return { ok: false, error: messageOf(error, "Не вдалося видалити акаунт") };
  }
  return { ok: true };
}
