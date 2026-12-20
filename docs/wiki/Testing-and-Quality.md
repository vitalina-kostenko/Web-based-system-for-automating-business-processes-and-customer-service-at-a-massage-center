# Testing and Quality

| Command | What it checks |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint, FSD layer boundaries |
| `npm test` | unit tests without a database (170) |
| `npm run test:db` | integration tests with a database (78) |
| `npm run build` | Next.js build |
| `npm run check` | typecheck + lint + test |

## What is covered
- Slots, overlaps, booking limit, rescheduling, waitlist.
- Wallet, payments, refunds, packages, package cancellation.
- Roles, invitations, booking permissions.
- Promo codes and their usage analytics (uses, unique clients, discounts, cancelled bookings excluded).
- Encryption: per-field keys, AAD binding, padding, key rotation, `v1` compatibility; rate limits under parallel load, activity log, data export, blocked direct email change and deletion.
- Shop and stock, habits and rewards, chat.
- Telegram: linking, one-time tokens, reminders without repeats, rescheduling with buttons, bot language, blocked bot.
- Email templates, SMTP configuration and notification texts.

## CI
GitHub Actions (`.github/workflows/ci.yml`) on every pull request and push to `main`: typecheck, lint, unit tests, `npm audit`.
Dependabot suggests dependency updates every week.
