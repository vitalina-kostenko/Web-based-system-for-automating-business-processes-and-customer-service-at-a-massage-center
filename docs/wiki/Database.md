# Database

Neon Postgres + Drizzle ORM. Schema: `src/shared/models/db.schema.ts`, applied with `npm run db:push`.
At runtime the pooled `DATABASE_URL` is used, schema changes use `DATABASE_URL_UNPOOLED`.

> `npm run db:seed` **overwrites all data**. Run it only on a local or test database, never on production.

## Table groups
| Group | Tables |
|---|---|
| Accounts and security | `user`, `session`, `account`, `verification`, `two_factor`, `rate_limit`, `action_limits`, `audit_log`, `staff_invites` |
| Center | `locations`, `masters`, `master_photos`, `services`, `master_services`, `master_schedules` |
| Bookings | `appointments`, `waitlist`, `reviews`, `client_ratings`, `promo_codes` |
| Money | `wallet_transactions`, `payments`, `packages`, `client_packages`, `subscriptions` |
| Client | `client_preferences`, `habits`, `dashboard_layouts`, `notifications` |
| Communication | `conversations`, `messages` |
| Shop | `partners`, `products`, `orders` |
| Telegram | `telegram_links` (chat, settings, bot language), `telegram_link_tokens`, `reminder_log`, `auto_bookings` |

## Main relations
```mermaid
erDiagram
  user ||--o{ appointments : books
  masters ||--o{ appointments : performs
  services ||--o{ appointments : "is booked"
  masters ||--o{ master_services : ""
  services ||--o{ master_services : ""
  masters ||--o{ master_schedules : works
  locations ||--o{ masters : "city"
  appointments ||--o| reviews : "rated by"
  user ||--o{ wallet_transactions : owns
  user ||--o| telegram_links : "connects"
  conversations ||--o{ messages : contains
```

## Integrity rules
- Price, discount, promo code with the discount amount (`promo_discount`) and the client name are fixed in the booking at the time of booking.
- The wallet balance is not stored separately: it is the sum of `wallet_transactions`.
- The loyalty tier is computed from completed bookings.
- A promo code use is claimed with an atomic `UPDATE ... WHERE used_count < max_uses`.
- Phone numbers, booking notes and chat messages are stored encrypted (AES-256-GCM, format v2, see [Encryption](Encryption)).
- `reminder_log` guarantees that one reminder is never sent twice.
