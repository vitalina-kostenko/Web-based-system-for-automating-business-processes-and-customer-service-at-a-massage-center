import { eq } from "drizzle-orm";
import { db, telegramLinks, user as userTable } from "@/shared/models";
import { sendMail, type IMail } from "@/shared/services/mail/mail.service";
import { sendTelegram, type Sender } from "@/shared/services/telegram/telegram.service";
import { makeT } from "@/shared/i18n/translate.util";
import type { Locale } from "@/shared/i18n/locales.constants";
import { absoluteLink } from "@/shared/services/notify/app-url.util";
import { renderEmail, type IEmailContent } from "@/shared/services/notify/email-template.util";

// interface
export interface IDelivery {
  title: string;
  body: string;
  link?: string;
  linkLabel?: string;
  rows?: IEmailContent["rows"];
}

export interface IDeliveryResult { email: boolean; telegram: boolean }
type Mailer = (mail: IMail) => Promise<unknown>;

// utils
export function telegramText(delivery: IDelivery, locale: Locale = "uk") {
  const t = makeT(locale);
  const url = delivery.link ? absoluteLink(delivery.link) : "";
  const rows = delivery.rows?.length ? `\n\n${delivery.rows.map((row) => `${t(row.label)}: ${row.value}`).join("\n")}` : "";

  return `🔔 ${t(delivery.title)}\n\n${t(delivery.body)}${rows}${url ? `\n\n${t(delivery.linkLabel ?? "Open")}: ${url}` : ""}`;
}

export function emailFor(to: string, delivery: IDelivery, locale: Locale = "uk"): IMail {
  const t = makeT(locale);
  const url = delivery.link ? absoluteLink(delivery.link) : "";

  const { html, text } = renderEmail(
    {
      title: t(delivery.title),
      intro: t(delivery.body),
      rows: delivery.rows?.map((row) => ({ label: t(row.label), value: row.value })),
      button: url ? { label: t(delivery.linkLabel ?? "Open in Calma"), url } : undefined,
    },
    "Calma",
    (text) => t(text),
  );

  return { to, subject: t(delivery.title), text, html };
}

export async function deliverToUser(
  userId: string,
  delivery: IDelivery,
  channels: { mail?: Mailer; telegram?: Sender } = {},
): Promise<IDeliveryResult> {
  const mail = channels.mail ?? sendMail;
  const telegram = channels.telegram ?? sendTelegram;
  const [account] = await db.select({ email: userTable.email }).from(userTable).where(eq(userTable.id, userId));
  const [link] = await db.select({ chatId: telegramLinks.chatId, locale: telegramLinks.locale }).from(telegramLinks).where(eq(telegramLinks.userId, userId));
  const result: IDeliveryResult = { email: false, telegram: false };

  if (account?.email) {
    result.email = await Promise.resolve(mail(emailFor(account.email, delivery, (link?.locale as Locale | undefined) ?? "uk"))).then(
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
