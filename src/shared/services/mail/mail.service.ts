import nodemailer from "nodemailer";
import { renderEmail } from "../notify/email-template.util";

// interface
export type Mail = { to: string; subject: string; text: string; html?: string };

const smtpConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);

export const isMailConfigured = () => Boolean(smtpConfigured() || process.env.RESEND_API_KEY);

// Gmail: пароль застосунку з акаунта Google, порт 465 із TLS
function smtpTransport() {
  const port = Number(process.env.SMTP_PORT ?? 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

const sent: Mail[] = [];
export const devOutbox = () => sent;

export async function sendMail(mail: Mail) {
  if (!isMailConfigured()) {
    sent.push(mail);
    if (sent.length > 50) sent.shift();
    console.info(`[mail] → ${mail.to}: ${mail.subject}\n${mail.text}`);
    return { ok: true as const, dev: true };
  }
  const html = mail.html ?? `<p>${mail.text.replace(/\n/g, "<br>")}</p>`;
  if (smtpConfigured()) {
    await smtpTransport().sendMail({
      from: process.env.MAIL_FROM ?? `Calma <${process.env.SMTP_USER}>`,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html,
    });
    return { ok: true as const, dev: false };
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "Calma <onboarding@resend.dev>",
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html,
    }),
  });
  if (!response.ok) throw new Error(`Mail failed: ${response.status}`);
  return { ok: true as const, dev: false };
}

export function actionMail(to: string, subject: string, intro: string, url: string, button: string): Mail {
  const { html, text } = renderEmail({ title: subject, intro, button: { label: button, url }, note: "Якщо це були не ви, просто проігноруйте лист." });
  return { to, subject, text, html };
}
