# Security

Last reviewed on 20.12.2026: code, tests and the live site.

## Defense in depth

A request has to pass several independent layers before it can change data. Breaking one layer does not open the data.

```mermaid
flowchart TB
  r([Request]) --> h["1. Edge and headers<br/>HTTPS + HSTS, CSP, X-Frame-Options DENY, nosniff"]
  h --> a["2. Authentication<br/>Better Auth session cookie, 2FA (TOTP), verified email"]
  a --> l["3. Rate limits<br/>per IP for auth, per user for actions, in Postgres"]
  l --> z["4. Authorization<br/>requireUser / requireStaff / requireAdmin + record owner check"]
  z --> v["5. Validation<br/>zod schemas, status machine, booking and money rules"]
  v --> t["6. Transactions and locks<br/>advisory locks, conditional updates"]
  t --> e["7. Data at rest<br/>field encryption v2, scrypt password hashes, hashed tokens"]
  e --> o["8. Observability and recovery<br/>activity log, encrypted daily backup, point-in-time restore"]
```

## Sign-in with 2FA

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant A as Better Auth
  participant RL as rate_limit (Postgres)
  participant DB as Postgres
  U->>A: email + password
  A->>RL: sign-in counter for this IP (10/min)
  alt over the limit
    A-->>U: 429 too many attempts
  else
    A->>DB: scrypt verify
    alt wrong password
      A-->>U: 401 Invalid email or password
    else 2FA enabled
      A-->>U: ask for the 6-digit code
      U->>A: TOTP code (or a backup code)
      A->>RL: 2FA counter (5/min)
      A->>DB: verify, create session
      A-->>U: session cookie (httpOnly, secure)
    else no 2FA
      A->>DB: create session
      A-->>U: session cookie
    end
  end
```

The error never says whether the email exists, so the form cannot be used to collect registered addresses.

## Rate limits

| Scope | Limit | Store |
|---|---|---|
| Sign-in | 10 per minute per IP | `rate_limit` |
| Sign-up | 5 per minute per IP | `rate_limit` |
| Password reset, resend verification | 3 per 5 minutes per IP | `rate_limit` |
| 2FA code, backup code | 5 per minute per IP | `rate_limit` |
| Email change, account deletion | 5 per 5 minutes | `rate_limit` |
| Dashboard actions (payments, rescheduling, reviews, photos, ratings, schedule) | 20 per minute per user | `action_limits` |
| Booking, payment | 10 per minute per user | `action_limits` |
| Telegram bot | 20 messages and 40 button presses per minute per chat | `action_limits` |
| Chat messages | 30 per minute per user | `action_limits` |

Counters live in Postgres, not in memory, because Vercel runs many short-lived server instances that do not share memory.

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
| Card payment fraud | sealed payments (HMAC), result only from the bank, decline limits, unique invoices, see [Payment Specification](Payment-Specification) | `src/features/checkout`, `payment-guard.util.ts` | `checkout.test.ts`, `checkout.db.test.ts` |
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
- Online payment runs in test mode (`PAYMENT_PROVIDER=test`) and accepts only published test cards. Card numbers are never stored or logged; with `monobank` they are entered on the bank's page. See [Payments and Wallet](Payments-and-Wallet).
- The encryption key lives in Vercel environment variables; a KMS would be the next step.
