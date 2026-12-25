# Database

Neon Postgres + Drizzle ORM. Schema: `src/shared/models/db.schema.ts`, applied with `npm run db:push`.
At runtime the pooled `DATABASE_URL` is used, schema changes use `DATABASE_URL_UNPOOLED`.

> `npm run db:seed` **overwrites all data**. Run it only on a local or test database, never on production.

## Table groups
| Group | Tables |
|---|---|
| Accounts and security | `user`, `session`, `account`, `verification`, `two_factor`, `rate_limit`, `action_limits`, `audit_log`, `staff_invites` |
| Center | `locations`, `masters`, `master_photos`, `services`, `master_services`, `master_schedules`, `master_time_off`, `master_rates` |
| Bookings | `appointments`, `waitlist`, `reviews`, `client_ratings`, `promo_codes`, `visit_notes` |
| Money | `wallet_transactions`, `payments`, `packages`, `client_packages`, `subscriptions`, `gift_certificates` |
| Client | `client_preferences`, `habits`, `dashboard_layouts`, `notifications`, `referral_codes`, `referrals` |
| Communication | `conversations`, `messages` |
| Shop | `partners`, `products`, `orders` |
| Telegram | `telegram_links` (chat, settings, bot language), `telegram_link_tokens`, `reminder_log`, `auto_bookings` |

## Entity relationship diagram

Core of the system: people, the center and bookings.

```mermaid
erDiagram
  user {
    text id PK
    text email UK
    text role "client | staff | support | admin"
    text phone "encrypted"
    bool two_factor_enabled
    text preferred_location_id
  }
  locations {
    text id PK
    text city
    text address
  }
  masters {
    text id PK
    text name
    text specialty
    text location_id FK
    text user_id FK "staff account"
    jsonb certificates
  }
  services {
    text id PK
    text name
    int duration_min
    int price
    text_array tags "free_first ..."
  }
  master_services {
    text master_id PK
    text service_id PK
  }
  master_schedules {
    text master_id PK
    int weekday PK
    int start_min
    int end_min
  }
  appointments {
    text id PK
    text user_id
    text master_id FK
    text service_id FK
    timestamp starts_at
    timestamp ends_at
    text status
    int price
    int discount_percent
    text promo_code
    int promo_discount
    text notes "encrypted"
    text payment_status
    text payment_method
  }
  reviews {
    text appointment_id UK
    int rating
  }
  client_ratings {
    text appointment_id FK
  }
  promo_codes {
    text code UK
    text kind "percent | fixed"
    int value
    int max_uses
    int used_count
  }
  locations ||--o{ masters : "works in"
  user |o--o| masters : "staff account"
  masters ||--o{ master_services : ""
  services ||--o{ master_services : ""
  masters ||--o{ master_schedules : "weekly hours"
  user ||--o{ appointments : books
  masters ||--o{ appointments : performs
  services ||--o{ appointments : "booked as"
  appointments ||--o| reviews : "reviewed by client"
  appointments ||--o| client_ratings : "rated by master"
  promo_codes ||--o{ appointments : "applied to"
```

Money, packages and the shop:

```mermaid
erDiagram
  user ||--o{ wallet_transactions : "ledger"
  user ||--o{ payments : pays
  packages ||--|{ package_items : contains
  services ||--o{ package_items : ""
  user ||--o{ client_packages : owns
  packages ||--o{ client_packages : "bought as"
  client_packages ||--|{ client_package_credits : credits
  user ||--o{ subscriptions : "support plan"
  partners ||--o{ products : sells
  user ||--o{ orders : places
  orders ||--|{ order_items : contains
  products ||--o{ order_items : ""
  locations ||--o{ orders : "pickup at"
```

Communication, reminders and the client's own space:

```mermaid
erDiagram
  user ||--o{ conversations : "client side"
  masters ||--o{ conversations : "master chat"
  conversations ||--o{ messages : "encrypted body"
  user ||--o{ notifications : receives
  user ||--o| telegram_links : "chat_id, locale"
  user ||--o{ telegram_link_tokens : "15 min, hashed"
  user ||--o| auto_bookings : "every N days"
  user ||--o{ reminder_log : "sent once"
  user ||--o| client_preferences : "onboarding answers"
  user ||--o{ habits : tracks
  habits ||--o{ habit_checkins : days
  user ||--o{ waitlist : waits
  user ||--o{ audit_log : "actor of"
  user ||--o{ staff_invites : "invited by owner"
```

## Why some values are copied instead of joined

| Copied value | Where | Reason |
|---|---|---|
| client name and email | `appointments` | the booking stays readable after an account is deleted |
| price, discount, promo discount | `appointments` | history and analytics must not change when prices change |
| order item price | `order_items` | the receipt keeps the price at purchase time |
| bot language | `telegram_links.locale` | the bot language is independent of the site language |

## Integrity rules
- Price, discount, promo code with the discount amount (`promo_discount`) and the client name are fixed in the booking at the time of booking.
- The wallet balance is not stored separately: it is the sum of `wallet_transactions`.
- The loyalty tier is computed from completed bookings.
- A promo code use is claimed with an atomic `UPDATE ... WHERE used_count < max_uses`.
- Phone numbers, booking notes and chat messages are stored encrypted (AES-256-GCM, format v2, see [Encryption](Encryption)).
- `reminder_log` guarantees that one reminder is never sent twice.
