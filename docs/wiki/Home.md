# Calma - massage center web system

Qualification work: automation of business processes and customer service at a massage center.

**Live site:** https://web-based-system-for-automating-bus.vercel.app

Calma covers the whole client journey, from choosing a massage and a master to payment, Telegram reminders and a review after the visit.
The center owner runs the calendar, team, services, promo codes and shop, and sees analytics and an activity log.

## System context

```mermaid
flowchart LR
  client([Client])
  master([Master])
  support([Support])
  owner([Owner / admin])

  subgraph vercel[Vercel]
    app[Next.js 16 app<br/>pages, server actions, API routes]
    cron[[Daily cron<br/>/api/cron/daily]]
  end

  db[(Neon Postgres)]
  tg[Telegram Bot API]
  mail[Gmail SMTP / Resend]
  gh[GitHub Actions<br/>CI, backup, wiki]

  client -- browser --> app
  master -- browser --> app
  support -- browser --> app
  owner -- browser --> app
  client <-- chat, reminders --> tg
  tg -- webhook --> app
  app -- Bot API --> tg
  app -- Drizzle ORM --> db
  app -- email --> mail
  cron --> app
  gh -- pg_dump --> db
```

## How a request travels

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant P as Page (server component)
  participant A as Server action
  participant D as Domain (features / entities)
  participant DB as Postgres
  B->>P: GET /dashboard/book
  P->>DB: session + data (Better Auth, Drizzle)
  P-->>B: HTML streamed from the server
  B->>A: form submit (server action)
  A->>A: requireUser / requireAdmin, zod validation, rate limit
  A->>D: bookAppointment(user, request)
  D->>DB: transaction with advisory lock
  DB-->>D: committed
  D-->>A: result
  A-->>B: revalidated page
```

## Contents

| Page | What you learn there |
|---|---|
| [Features](Features) | everything Calma does, per role |
| [Roles and Access](Roles-and-Access) | the four roles, access matrix, how a role is decided, invitations |
| [Architecture](Architecture) | stack, FSD layers, folder map, live sync, key engineering decisions |
| [Booking Flow](Booking-Flow) | slots, the booking transaction, status machine, cancellation and no-show rules, loyalty |
| [Payments and Wallet](Payments-and-Wallet) | wallet ledger, payment settlement, refunds, packages, shop orders |
| [Payment Specification](Payment-Specification) | requirements, states, data, threats and acceptance checks of card payments |
| [Database](Database) | full ER diagram, table groups, integrity rules |
| [Security](Security) | defense in depth, sign-in with 2FA, rate limits, threat table |
| [Encryption](Encryption) | field encryption v2, key derivation, AAD, rotation |
| [Telegram Bot](Telegram-Bot) | linking, webhook, rescheduling in chat, daily reminders |
| [Notifications and Email](Notifications-and-Email) | one notify service, three channels, email transports |
| [Languages](Languages) | EN / UA / RU and how translation works |
| [SEO and Speed](SEO-and-Speed) | language addresses, metadata, sitemap, images, what is loaded and how to measure it |
| [Setup and Deployment](Setup-and-Deployment) | local run, environment variables, delivery pipeline |
| [Testing and Quality](Testing-and-Quality) | test pyramid, what is covered, CI |
| [Backups](Backups) | two backup levels and restore |

## Numbers at a glance

| | |
|---|---|
| Database tables | 43 |
| Roles | 4 (client, staff, support, admin) |
| Interface languages | 3 |
| Unit tests / integration tests | 170 / 78 |
| Cities in the demo data | 5 |

## Stack in short
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · Neon Postgres · Better Auth · Gmail SMTP / Resend · Telegram Bot API · Vercel · GitHub Actions.
