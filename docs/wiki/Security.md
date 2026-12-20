# Security

Last reviewed on 20.12.2026: code, tests and the live site.

## Threats and protections
| Threat | Protection | Where in code | How it was checked |
|---|---|---|---|
| Password guessing | per-IP limits: sign-in 10/min, sign-up 5/min, reset and resend 3 per 5 min, 2FA code 5/min; counters in Postgres, shared by all servers | `auth.config.ts` → `rateLimit` | counters visible in the `rate_limit` table in production |
| Stolen password | 2FA (TOTP) with 8 backup codes; staff see a reminder while 2FA is off; email when 2FA is turned off | `twoFactor` plugin, `/two-factor`, profile | code |
| Someone else's email at sign-up | email verification when mail is configured | `emailVerification` | see "Known limits" |
| Forgotten password | 30-minute link, all sessions end after the change, notification email | `sendResetPassword`, `/forgot-password` | code |
| Account takeover | email change and deletion only with the password in the profile, email to the old address; direct calls to `/api/auth/change-email` and `/api/auth/delete-user` are refused (403) | `manage-account`, `hooks.before` in `auth.config.ts` | `security.db.test.ts` |
| Database leak | phone, booking notes and chat encrypted with AES-256-GCM + HKDF per-field keys + AAD binding; passwords only as scrypt hashes; 2FA secret encrypted | `field-crypto.util.ts`, [Encryption](Encryption) | `crypto.test.ts`, export test |
| XSS, clickjacking | CSP, X-Frame-Options DENY, nosniff, HSTS, Referrer-Policy, Permissions-Policy | `next.config.ts` | headers present on the live site |
| Booking and payment spam | at most 3 future bookings; booking 10/min, payment 10/min, account actions 5 per 5 min | `booking.service.ts`, `rate-limit.service.ts` | limit test (50 parallel requests → exactly 10) |
| Double charge | wallet under an advisory lock, a payment settles exactly once | `wallet.queries.ts`, `settle.service.ts` | wallet tests |
| Staff abuse | activity log: statuses, no-shows, refunds, team, services, promo codes, account security | `/dashboard/admin/audit` | page closed without sign-in |
| Role permissions | the server decides the role; every action checks who owns the booking | `session.service.ts`, actions | role tests |
| Personal data law | consent at sign-up (checked on the server), `/privacy` policy, data export, account deletion | profile, `/api/me/export` | `/privacy` 200, export without sign-in 401 |
| Data loss | daily encrypted backup + Neon point-in-time restore | [Backups](Backups) | `backup.yml` workflow |
| Action flooding in the dashboard | 20 actions/min per user for payments, rescheduling, reviews, photos, ratings, schedule; bot 20 messages and 40 buttons per minute | `actionLimit` | code |
| Weak password | at least 10 characters on the server and in forms | `auth.config.ts` | code |
| Page and API crashes | error pages without technical details, 500 as safe JSON | `app/error.tsx`, `route-handler.util.ts` | code |
| Vulnerable libraries | weekly Dependabot, `npm audit` in CI | `.github/` | code |
| Forged Telegram requests | secret webhook header, bot setup for admins only | `/api/telegram/webhook`, `/api/telegram/setup` | setup without sign-in 403 |

## Found and fixed during the review
- Better Auth exposes `/api/auth/change-email` and `/api/auth/delete-user` by default. With a stolen session the email could be changed without the password and without a message to the old address. Now these paths work only through profile actions that check the password.

## Known limits
- **Email verification in production** needs a sender that can deliver to any address: a verified domain in Resend (`MAIL_FROM`) or SMTP (`SMTP_USER`, `SMTP_PASSWORD`). See [Notifications and Email](Notifications-and-Email).
- Sign-in limits are counted per IP. An attack on one account from many addresses is not stopped; a per-email limit or a temporary account lock should be added.
- Online payment runs in test mode (`PAYMENT_PROVIDER=mock`).
- The encryption key lives in Vercel environment variables; a KMS would be the next step.
