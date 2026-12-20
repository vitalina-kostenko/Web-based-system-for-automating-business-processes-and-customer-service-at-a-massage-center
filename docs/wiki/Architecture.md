# Architecture

## Stack
| Part | Technology |
|---|---|
| Framework | Next.js 16, App Router, server actions, React 19 |
| Language | TypeScript (strict) |
| Styles | Tailwind CSS 4, own components in `src/shared/ui` |
| Database | Neon Postgres, Drizzle ORM |
| Authentication | Better Auth: password, 2FA (TOTP), email verification |
| Email | Resend or SMTP (Gmail) |
| Messenger | Telegram Bot API (webhook) |
| Hosting | Vercel, daily cron `/api/cron/daily` |

## Feature-Sliced Design
The root `app/` holds only Next.js routes. Layers live in `src/`, imports go only downwards:

```
app → modules → widgets → features → entities → shared
```

```
src/
  app/        providers, global styles
  modules/    pages (*.page.tsx)
  widgets/    large blocks: app-shell, landing, visit-calendar, appointments-list ...
  features/   user actions: book-appointment, reschedule-appointment, checkout, reminders ...
  entities/   domain: appointment, master, service, wallet, telegram, notification, promo ...
  shared/     ui, models (DB schema), services (auth, mail, telegram, crypto), i18n, utils
```

ESLint (`eslint.config.mjs`) forbids imports from a higher layer, between slices of the same layer and around the public API (`index.ts`, `client.ts` for client components).

## File naming
`*.page.tsx`, `*.component.tsx`, `*.actions.ts`, `*.service.ts`, `*.queries.ts`, `*.util.ts`, `*.schema.ts`, `*.constants.ts`.

## Key decisions
- **No double booking.** The slot check is repeated inside a transaction with `pg_advisory_xact_lock` per master.
- **Money.** The wallet balance is the sum of transactions and changes under an advisory lock; a payment settles exactly once.
- **Shop stock** is reserved with an atomic `UPDATE ... WHERE stock >= N`.
- **Notifications** go through one `notify` service: site, email and Telegram.
- **Booking state machine:** `pending → confirmed → completed`, or `cancelled` / `no_show`.
- **Personal data** is encrypted in the application before it is stored, see [Encryption](Encryption).

## Free slot algorithm
`src/entities/appointment/lib/slots.util.ts`: 30-minute steps inside the master's working hours; slots in the past, outside the day and overlapping busy intervals are dropped.
