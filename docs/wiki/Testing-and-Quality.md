# Testing and Quality

| Command | What it checks |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint, FSD layer boundaries |
| `npm test` | unit tests without a database (202) |
| `npm run test:db` | integration tests with a database (164) |
| `npm run build` | Next.js build |
| `npm run check` | typecheck + lint + test |

## Test pyramid

```mermaid
flowchart TB
  e2e["Visual checks<br/>puppeteer screenshots of key pages, three languages"]
  db["Integration tests (164)<br/>real Postgres: transactions, locks, limits, bot flows"]
  unit["Unit tests (202)<br/>pure functions: slots, prices, status machine, crypto, texts"]
  static["Static checks<br/>TypeScript strict, ESLint with FSD boundaries, npm audit"]
  static --> unit --> db --> e2e
```

Most rules are written as pure functions in `lib/` (`*.util.ts`), so they are tested in milliseconds without a database. Integration tests then check the parts only a real database can prove: two parallel bookings, 50 parallel requests against a limit, a payment callback that arrives twice.

## What is covered
- Slots, overlaps, booking limit, rescheduling, waitlist.
- Wallet, payments, refunds, packages, package cancellation.
- Roles, invitations, booking permissions.
- Promo codes and their usage analytics (uses, unique clients, discounts, cancelled bookings excluded).
- Time off, moving a booking to another master, gift certificates, visit notes, invitation bonuses, pay and the Excel report (`scripts/centre-tools.db.test.ts`, `scripts/payroll.test.ts`).
- Encryption: per-field keys, AAD binding, padding, key rotation, `v1` compatibility; rate limits under parallel load, activity log, data export, blocked direct email change and deletion.
- Card payments: server actions with a replaced session (other clients, no session, broken input, limits), the bank webhook with real signatures and a simulated bank, races between payment and cancellation.
- Shop and stock, habits and rewards, chat, unread counters and the chat dock data.
- Telegram: linking, one-time tokens, reminders without repeats, rescheduling with buttons, bot language, blocked bot.
- Mobile menu contents and the questions before cancelling (`scripts/navigation.test.ts`).
- Language addresses, redirects, page metadata and structured data (`scripts/seo.test.ts`).
- Email templates, SMTP configuration and notification texts.

## Do the tests notice a broken protection?
On 25 December 2026 21 protections of the payment code were removed one by one (owner check, seal, amount check, signature, locks and so on) and the payment tests were run each time. 20 removals made the tests fail. The last one, the wallet lock on a status change, is a second line of defence: the booking row lock still protects the money.

## CI
GitHub Actions (`.github/workflows/ci.yml`) on every pull request and push to `main`: typecheck, lint, unit tests, `npm audit`.
Dependabot suggests dependency updates every week.
