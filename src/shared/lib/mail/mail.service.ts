// Відправка листів. З RESEND_API_KEY листи йдуть через Resend (resend.com, безкоштовно до 3000 листів на місяць).
// Без ключа лист виводиться в журнал сервера: зручно для розробки й захисту, але підтвердження пошти тоді не вимагається.

// interface
export type Mail = { to: string; subject: string; text: string; html?: string };

export const isMailConfigured = () => Boolean(process.env.RESEND_API_KEY);

const sent: Mail[] = [];
/** Останні «надіслані» листи в режимі без поштового сервісу (для тестів). */
export const devOutbox = () => sent;

export async function sendMail(mail: Mail) {
  if (!isMailConfigured()) {
    sent.push(mail);
    if (sent.length > 50) sent.shift();
    console.info(`[mail] → ${mail.to}: ${mail.subject}\n${mail.text}`);
    return { ok: true as const, dev: true };
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "Calma <onboarding@resend.dev>",
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html ?? `<p>${mail.text.replace(/\n/g, "<br>")}</p>`,
    }),
  });
  if (!response.ok) throw new Error(`Mail failed: ${response.status}`);
  return { ok: true as const, dev: false };
}

/** Простий лист із кнопкою-посиланням. */
export function actionMail(to: string, subject: string, intro: string, url: string, button: string): Mail {
  return {
    to,
    subject,
    text: `${intro}\n\n${button}: ${url}\n\nЯкщо це були не ви, просто проігноруйте лист.`,
    html: `<div style="font-family:sans-serif;max-width:480px"><p>${intro}</p><p><a href="${url}" style="display:inline-block;background:#2f7d6a;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none">${button}</a></p><p style="color:#777;font-size:13px">Якщо це були не ви, просто проігноруйте лист.</p></div>`,
  };
}
