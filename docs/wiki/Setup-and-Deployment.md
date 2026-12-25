# Setup and Deployment

## Local
```bash
npm install
cp .env.example .env.local     # fill in the variables
npm run db:push                # create tables
npm run db:seed                # sample data (local database only!)
npm run dev
```

## Environment variables
| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon Postgres |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | sessions; the site address must match the one users sign in from |
| `NEXT_PUBLIC_APP_URL` | public https address for links in emails and Telegram |
| `DATA_ENCRYPTION_KEY` | master key for field encryption, 64 hex characters (`openssl rand -hex 32`) |
| `DATA_ENCRYPTION_KEYS` | optional, for key rotation, see [Encryption](Encryption) |
| `SMTP_USER`, `SMTP_PASSWORD` | email through Gmail SMTP |
| `RESEND_API_KEY`, `MAIL_FROM` | email through Resend |
| `PAYMENT_PROVIDER` | `test` (default) for test cards or `monobank` for the bank page |
| `MONOBANK_TOKEN` | monobank acquiring token, test or live; required only for `monobank` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | bot |
| `CRON_SECRET` | protects the daily cron |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | contact in the privacy policy |

Secrets are never committed: `.env.local` is in `.gitignore`.

## Vercel
- The project is connected to GitHub; every push creates a deployment.
- After changing variables, redeploy.
- Cron: `vercel.json` → `/api/cron/daily` every day at 05:00 UTC.
- Sign-in works only from the main site address: other addresses get "Invalid origin" from Better Auth.

## Schema changes in production
Only non-destructive changes (`add column ... default`, `insert ... on conflict do nothing`). Never run `db:seed` on production.

## Maintenance scripts
| Command | What it does |
|---|---|
| `npm run db:backup` | manual encrypted backup, see [Backups](Backups) |
| `npm run db:reencrypt` | dry run of field re-encryption; add `--apply` to write, see [Encryption](Encryption) |
