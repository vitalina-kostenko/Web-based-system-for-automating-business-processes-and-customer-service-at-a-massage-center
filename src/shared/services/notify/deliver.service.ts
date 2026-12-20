import { eq } from "drizzle-orm";
import { db, telegramLinks, user as userTable } from "@/shared/models";
import { sendMail, type Mail } from "../mail/mail.service";
import { sendTelegram, type Sender } from "../telegram/telegram.service";
import { makeT } from "@/shared/i18n/translate.util";
import type { Locale } from "@/shared/i18n/locales.constants";
import { absoluteLink } from "./app-url.util";
import { renderEmail, type EmailContent } from "./email-template.util";

// interface
export type Delivery = {
  title: string;
  body: string;
  /** Path on the site, for example /privacy#refunds. Becomes a button in email and a link in Telegram. */
  link?: string;
  linkLabel?: string;
  rows?: EmailContent["rows"];
};
export type DeliveryResult = { email: boolean; telegram: boolean };
type Mailer = (mail: Mail) => Promise<unknown>;

// utils
export function telegramText(delivery: Delivery, locale: Locale = "uk") {
  const t = makeT(locale);
  const url = delivery.link ? absoluteLink(delivery.link) : "";
  const rows = delivery.rows?.length ? `\n\n${delivery.rows.map((row) => `${t(row.label)}: ${row.value}`).join("\n")}` : "";
  return `🔔 ${t(delivery.title)}\n\n${t(delivery.body)}${rows}${url ? `\n\n${t(delivery.linkLabel ?? "Відкрити")}: ${url}` : ""}`;
}

export function emailFor(to: string, delivery: Delivery): Mail {
  const url = delivery.link ? absoluteLink(delivery.link) : "";
  const { html, text } = renderEmail({
    title: delivery.title,
    intro: delivery.body,
    rows: delivery.rows,
    button: url ? { label: delivery.linkLabel ?? "Відкрити в Calma", url } : undefined,
  });
  return { to, subject: delivery.title, text, html };
}

/**
 * Sends one event to every channel the user has: email and, when the bot is connected, Telegram.
 * A failing channel never blocks the other one or the action that caused the event.
 */
export async function deliverToUser(
  userId: string,
  delivery: Delivery,
  channels: { mail?: Mailer; telegram?: Sender } = {},
): Promise<DeliveryResult> {
  const mail = channels.mail ?? sendMail;
  const telegram = channels.telegram ?? sendTelegram;
  const [account] = await db.select({ email: userTable.email }).from(userTable).where(eq(userTable.id, userId));
  const [link] = await db.select({ chatId: telegramLinks.chatId, locale: telegramLinks.locale }).from(telegramLinks).where(eq(telegramLinks.userId, userId));
  const result: DeliveryResult = { email: false, telegram: false };
  if (account?.email) {
    result.email = await Promise.resolve(mail(emailFor(account.email, delivery))).then(
      () => true,
      (error) => (console.error("[notify] email failed", error), false),
    );
  }
  if (link?.chatId) {
    const sent = await telegram(link.chatId, telegramText(delivery, link.locale === "ru" || link.locale === "uk" ? link.locale : "en")).catch(() => ({ ok: false as const }));
    result.telegram = sent.ok;
  }
  return result;
}
