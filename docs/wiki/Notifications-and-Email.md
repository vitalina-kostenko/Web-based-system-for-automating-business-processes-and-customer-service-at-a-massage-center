# Notifications and Email

All events go through one `notify` service (`src/entities/notification`, `src/shared/services/notify`):

| Channel | When |
|---|---|
| Site (bell icon) | always |
| Email | when SMTP or Resend is configured |
| Telegram | when the client has connected the bot |

```mermaid
flowchart LR
  ev([Domain event<br/>booking, payment, order ...]) --> notify["notify(userId, title, body, options)"]
  notify --> inapp[(notifications table)]
  inapp --> bell[Bell in the dashboard<br/>+ live sync]
  notify --> deliver[deliverToUser]
  deliver --> mail{SMTP or Resend<br/>configured?}
  mail -- yes --> tpl[Branded HTML template] --> inbox[Email]
  mail -- no --> log[Server log]
  deliver --> tgq{Telegram linked?}
  tgq -- yes --> tl[Text in the bot language,<br/>with buttons] --> chat[Telegram]
```

A channel that fails does not stop the others and does not cancel the action itself.

## Events
New booking, confirmation, rescheduling (with "Was" and "Now"), cancellation with a refund, no-show, payment, package, shop order, waitlist, auto-booking.

## Email
- Email template in the site style: `email-template.util.ts`.
- Email verification, password reset, password change, email change, 2FA turned off.
- Sender: `MAIL_FROM`, or `Calma <SMTP_USER>` when SMTP is used.
- Choice of transport: SMTP when `SMTP_USER` and `SMTP_PASSWORD` are set, otherwise Resend when `RESEND_API_KEY` is set, otherwise the email is written to the server log (handy locally).

### Email through Gmail (SMTP)
| Variable | Value |
|---|---|
| `SMTP_USER` | the Gmail / Google Workspace address that sends the email |
| `SMTP_PASSWORD` | a Google app password (16 characters), not the mailbox password; mark it Sensitive in Vercel |

Optional: `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default 465), `MAIL_FROM`.
The app password is created in the Google account (2-Step Verification required): Security → App passwords. Gmail allows about 500 emails a day.

### Email through Resend with your own domain
1. Resend → Domains → Add domain (a domain you own).
2. Add the DNS records (MX, SPF, DKIM, preferably DMARC) at the domain's DNS provider.
3. Wait for the Verified status.
4. In Vercel set `MAIL_FROM=Calma <no-reply@your-domain>` and redeploy.

Without a verified domain Resend sends from `onboarding@resend.dev` and delivers only to the Resend account owner's address.
