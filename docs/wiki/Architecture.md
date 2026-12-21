# Architecture

## Stack
| Part | Technology | Why this choice |
|---|---|---|
| Framework | Next.js 16, App Router, server actions, React 19 | pages and mutations on the server: no separate REST layer to secure |
| Language | TypeScript (strict) | the schema, actions and UI share types end to end |
| Styles | Tailwind CSS 4, own components in `src/shared/ui` | one design system, light and dark theme from CSS variables |
| Database | Neon Postgres, Drizzle ORM | real transactions and advisory locks, typed SQL, branching for tests and restores |
| Authentication | Better Auth | password, 2FA (TOTP), email verification, rate limits stored in Postgres |
| Email | Gmail SMTP or Resend | SMTP works without owning a domain |
| Messenger | Telegram Bot API (webhook) | reminders and booking actions where clients already are |
| Hosting | Vercel + Vercel Cron | deploy on every push, preview per branch |
| Automation | GitHub Actions | CI, daily encrypted backup, wiki publishing |

## Feature-Sliced Design

The root `app/` holds only Next.js routes (thin files that render a module). All logic lives in `src/`, split into layers. A layer may import only from layers **below** it.

```mermaid
flowchart TB
  routes["app/ (Next.js routes)<br/>page.tsx, route.ts"]
  modules["modules<br/>one page component per module + its elements/, layout"]
  widgets["widgets<br/>only header, footer, sidebar"]
  features["features<br/>user actions: book-appointment, checkout, reminders ..."]
  entities["entities<br/>domain: appointment, master, wallet, promo, telegram ..."]
  shared["shared<br/>ui, components, interfaces, models, services, i18n, utils"]
  routes --> modules --> widgets --> features --> entities --> shared
  modules -.-> features
  modules -.-> entities
  widgets -.-> entities
  features -.-> shared
```

Rules enforced by ESLint (`eslint.config.mjs`):
- no import from a higher layer;
- no import between two slices of the same layer (a feature cannot import another feature);
- imports only through a slice's public API: `index.ts` (server) or `client.ts` (client components).

### One slice from the inside

```mermaid
flowchart LR
  subgraph slice["features/book-appointment"]
    ui["ui/<br/>booking-form.component.tsx"]
    api["api/<br/>booking.actions.ts<br/>booking.service.ts"]
    lib["lib/<br/>pure helpers"]
    idx["index.ts / client.ts<br/>public API"]
  end
  ui --> api
  api --> lib
  idx --> ui
  idx --> api
  api --> ent["entities: appointment, wallet,<br/>package, promo, loyalty"]
```

| Segment | Holds |
|---|---|
| `ui/` | React components (`*.component.tsx`) |
| `api/` | server actions (`*.actions.ts`), services with transactions (`*.service.ts`), queries (`*.queries.ts`) |
| `lib/` | pure functions (`*.util.ts`), easy to unit-test |
| `model/` | types and constants |

## Where a component goes

| What it is | Where it lives | Example |
|---|---|---|
| A page | `modules/<page>/<page>.module.tsx`, one module per page; several routes reuse it with a `variant` | `AuthModule variant="sign-in" / "forgot-password" / "two-factor"` |
| A part of one page (including its forms, buttons and hooks) | `modules/<page>/elements/<name>/<name>.component.tsx` with its own `index.ts` | `dashboard/elements/client-overview/` |
| The app frame | `modules/layout` (`AppLayoutModule variant="dashboard" / "public" / "auth"`) | used by the route group layouts in `app/` |
| Header, footer, sidebar | `widgets/header`, `widgets/footer`, `widgets/sidebar` | nothing else is a widget |
| A user action reused by several modules | `features/<action>/ui/<name>/`, `api`, `lib`, `model` | `features/shop/ui/claim-gift-button/` |
| Domain data and its view | `entities/<entity>/api`, `lib`, `model`, `ui` | `entities/appointment/ui/appointment-list.component.tsx` with render slots |
| Reusable design primitive | `shared/ui` | `Card`, `PageTitle`, `TableHead`, `Badge`, `Select`, `DatePicker` |
| Reusable composed design (used by several modules) | `shared/components/<name>` | `StatsGridComponent`, `EmptyStateComponent`, `AuthCardComponent`, `FormMessageComponent` |
| A type used by several slices | `shared/interfaces` | `ActionResult<T>`, `ActionMessage`, `IClientRatingSummary`, `IReviewView` |

Naming and exports:

| Kind | File | Name | Export |
|---|---|---|---|
| Component | `<name>/<name>.component.tsx`, one folder per component | `PascalCaseComponent`, written as `const X: FC<Readonly<IProps>> = (props) => {...}` | `export default`; the folder's `index.ts` has `export { default as XComponent }`; outer barrels do not re-export components |
| Module | `<page>.module.tsx` | `PascalCaseModule` | `export default`, exported from `modules/<page>/index.ts` |
| Props | in the component file; destructured in the body (`const { a } = props`), passed explicitly (no `{...props}`) | `interface IProps` | not exported |
| Shared object type | `shared/interfaces/*.interface.ts` or `model/*.types.ts` | `interface IName` | named |
| Hook | `*.hook.ts` | `useName` | named |
| Constant | `*.constants.ts` next to its component (shared ones in `shared/constants`) | `UPPER_SNAKE_CASE` | named |
| Primitives in `shared/ui` | `*.component.tsx` | `Card`, `Badge`, `Select` | named (kept short on purpose) |

Every import uses the `@/` alias, relative imports are rejected by ESLint. Inside its own slice a file may import any segment (`@/features/shop/model/use-shop-action.hook`); another slice is reachable only through its `index.ts` or `client.ts` (custom rule `fsd/public-api`).

Code rules:
- no file longer than 700 lines (translation dictionaries are split into parts);
- repeated markup is generated from a constant array with `map` (table columns, stat rows, form fields);
- only section markers as comments: `// interface`, `// constant`, `// utils`, `// hook`, `// component`, `// module`, `// return`;
- blocks are separated by blank lines, and a marker comment always has a blank line before it;
- UI that only one module uses stays in that module's `elements/`; only UI reused by several modules moves to `features`, `entities` or `shared`;
- no Cyrillic in code: all text is English and Ukrainian or Russian lives only in `src/shared/i18n` (ESLint rule `no-restricted-syntax`);
- modules never query the database directly: queries live in entities.

## Folder map

```
app/                       Next.js routes only
  (auth)/ (dashboard)/     route groups
  api/                     auth, cron, telegram, sync, chat, me/export
src/
  app/                     providers, global styles
  modules/                 pages (*.module.tsx) with elements/, layout
  widgets/                 header, footer, sidebar
  features/                26 user actions
  entities/                domain slices
  shared/
    models/                Drizzle schema (db.schema.ts)
    services/              auth, mail, notify, telegram, crypto, audit
    i18n/                  dictionaries, getT / useT
    ui/                    Card, PageTitle, TableHead, Select, DatePicker, Badge ...
    components/            StatsGridComponent, EmptyStateComponent, AuthCardComponent, FormMessageComponent
    interfaces/            types shared by several slices
scripts/                   tests (*.test.ts), seed, backup, re-encryption
docs/wiki/                 this wiki (published by GitHub Actions)
```

## Server actions instead of a REST API

```mermaid
sequenceDiagram
  participant F as Form (client)
  participant A as "use server" action
  participant G as Guards
  participant S as Service
  F->>A: FormData
  A->>G: requireUser / requireStaff / requireAdmin
  A->>G: zod schema
  A->>G: actionLimit (20 per minute per user)
  A->>S: domain call
  S-->>A: { ok, error }
  A->>A: revalidatePath
  A-->>F: result shown in the form
```

Every action re-checks the session and the owner of the record on the server. The browser never decides a role, a price or a slot.

API routes exist only where something outside the browser calls in: Better Auth, the Telegram webhook, the Vercel cron, the sync fingerprint, chat polling and the personal data export.

## Live sync between devices

When the dashboard is open on a phone and a laptop, changes show up on the other device without a reload.

```mermaid
sequenceDiagram
  participant T1 as Tab on laptop
  participant API as /api/sync
  participant T2 as Tab on phone
  participant BC as BroadcastChannel
  loop every 15 s while the tab is visible
    T2->>API: GET fingerprint
    API-->>T2: hash of the user's data versions
    alt fingerprint changed
      T2->>T2: router.refresh()
    end
  end
  T1->>T1: action succeeded
  T1->>BC: "changed"
  BC-->>T1: other tabs of the same browser refresh at once
```

Returning to a tab triggers a check immediately.

## Key engineering decisions

| Problem | Decision |
|---|---|
| Two clients book the same slot | per-master `pg_advisory_xact_lock` + slot re-check inside the transaction ([Booking Flow](Booking-Flow)) |
| Parallel payments from one wallet | per-wallet advisory lock; balance = sum of a ledger ([Payments and Wallet](Payments-and-Wallet)) |
| Payment callback arrives twice | `UPDATE ... WHERE status = 'pending'` settles exactly once |
| Last item in stock | `UPDATE ... WHERE stock >= n` |
| Promo code limit | `UPDATE ... WHERE used_count < max_uses` |
| Prices change later | price, discount and promo discount frozen in the booking |
| Notifications in three channels | one `notify` service, a failed channel never breaks the action |
| Personal data in a dump | application-level encryption ([Encryption](Encryption)) |
| Reminder sent twice by a retried cron | `reminder_log` claim before sending |
| Serverless instances do not share memory | rate-limit counters in Postgres |

## Deployment view

```mermaid
flowchart LR
  dev[Developer] -- git push --> gh[GitHub]
  gh -- PR checks --> ci[CI: typecheck, lint, tests, npm audit]
  gh -- every push --> vercel[Vercel build]
  vercel -- branch --> preview[Preview URL]
  vercel -- main --> prod[Production]
  gh -- docs/wiki changed --> wiki[Publish wiki]
  sched[[GitHub schedule 03:17 Kyiv]] --> backup[Encrypted pg_dump]
  vcron[[Vercel cron 05:00 UTC]] --> prod
  prod --> neon[(Neon Postgres)]
  backup --> neon
```

## Free slot algorithm
`src/entities/appointment/lib/slots.util.ts`: 30-minute steps inside the master's working hours; slots in the past, past the end of the day and overlapping busy intervals are dropped. Details and the diagram are on [Booking Flow](Booking-Flow).
