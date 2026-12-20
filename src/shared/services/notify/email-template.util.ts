// interface
export type EmailContent = {
  /** Heading inside the letter. */
  title: string;
  /** Main paragraph. Plain text: it is escaped here. */
  intro: string;
  /** Key facts shown as a small table (amount, date, package...). */
  rows?: { label: string; value: string }[];
  button?: { label: string; url: string };
  /** Extra small print under the button, before the standard anti-phishing footer. */
  note?: string;
};

// constant
const BRAND = "#1d4a3e";
const ACCENT = "#2f7d6a";

// utils
export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Only http(s) links may become buttons, so a template can never carry a javascript: URL. */
export function safeUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : null;
}

const PHISHING_NOTE =
  "Calma ніколи не просить у листах пароль, код підтвердження чи дані банківської картки. Перш ніж натиснути кнопку, перевірте адресу сайту. Якщо лист здається підозрілим, просто проігноруйте його й напишіть нам.";

export function renderEmail(content: EmailContent, siteName = "Calma") {
  const url = content.button ? safeUrl(content.button.url) : null;
  const rows = (content.rows ?? [])
    .map(
      (row) =>
        `<tr><td style="padding:8px 0;color:#6b7b76;font-size:14px;border-bottom:1px solid #e4ece9">${escapeHtml(row.label)}</td><td style="padding:8px 0;text-align:right;font-weight:600;font-size:14px;border-bottom:1px solid #e4ece9">${escapeHtml(row.value)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html lang="uk"><body style="margin:0;background:#eef3f1;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#17332c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f1;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:${BRAND};padding:22px 28px;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:.3px">${escapeHtml(siteName)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escapeHtml(content.title)}</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#33504a">${escapeHtml(content.intro).replace(/\n/g, "<br>")}</p>
${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${rows}</table>` : ""}
${url ? `<p style="margin:0 0 20px"><a href="${escapeHtml(url)}" style="display:inline-block;background:${ACCENT};color:#ffffff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:600;font-size:15px">${escapeHtml(content.button!.label)}</a></p><p style="margin:0 0 18px;font-size:12px;color:#6b7b76;word-break:break-all">${escapeHtml(url)}</p>` : ""}
${content.note ? `<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#6b7b76">${escapeHtml(content.note)}</p>` : ""}
<p style="margin:18px 0 0;padding:12px 14px;background:#f2f6f4;border-radius:12px;font-size:12px;line-height:1.5;color:#6b7b76">${escapeHtml(PHISHING_NOTE)}</p>
</td></tr>
<tr><td style="padding:16px 28px;background:#f7faf9;font-size:12px;color:#8a9a95">${escapeHtml(siteName)}: масажний центр. Навчальний проєкт.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    content.title,
    "",
    content.intro,
    ...(content.rows?.length ? ["", ...content.rows.map((row) => `${row.label}: ${row.value}`)] : []),
    ...(url ? ["", `${content.button!.label}: ${url}`] : []),
    ...(content.note ? ["", content.note] : []),
    "",
    PHISHING_NOTE,
  ].join("\n");
  return { html, text };
}
