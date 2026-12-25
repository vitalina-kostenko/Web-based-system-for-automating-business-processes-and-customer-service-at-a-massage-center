# Telegram Bot

The bot sends reminders and lets clients manage bookings right in the chat. To connect: dashboard → "Reminders" → "Connect Telegram".

## Architecture

```mermaid
flowchart LR
  user([Client in Telegram]) <--> tg[Telegram servers]
  tg -- "POST /api/telegram/webhook<br/>X-Telegram-Bot-Api-Secret-Token" --> wh[Webhook route]
  wh --> bot[bot.service.ts<br/>commands and buttons]
  bot --> dom[Same domain services as the site:<br/>slots, reschedule, notify]
  dom --> db[(Postgres)]
  cron[[Vercel cron 05:00 UTC]] --> daily[daily.service.ts]
  daily --> db
  daily -- sendMessage --> tg
  bot -- sendMessage / editMessage --> tg
```

The webhook refuses any request without the secret header. The bot never has its own business rules: it calls the same services as the site, so a booking moved in Telegram follows exactly the same checks.

## Linking an account

```mermaid
sequenceDiagram
  autonumber
  actor U as Client
  participant S as Calma site
  participant DB as Postgres
  participant T as Telegram bot
  U->>S: Reminders → Connect Telegram
  S->>DB: telegram_link_tokens: SHA-256(token), expires in 15 min
  S-->>U: link t.me/bot?start=token
  U->>T: /start token
  T->>S: webhook
  S->>DB: find token by hash, not expired, delete it (one-time)
  S->>DB: telegram_links: user, chat_id, locale = en
  S-->>T: "Connected" + language buttons
```

## Commands
| Command | What it does |
|---|---|
| `/start` | greeting; with a token from the dashboard it links the account |
| `/visits` | upcoming visits with reschedule buttons |
| `/move` | reschedule a booking: booking → day → time |
| `/auto` | auto-booking: `/auto 20 18:00`, `/auto off`, `/auto on` |
| `/language` | bot language: English, Українська, Русский |
| `/help` | all commands |
| `/stop` | disconnect Telegram |

## Language
The bot speaks English by default. The language is stored per linked account (`telegram_links.locale`) and applies to bot replies, reminders and site notifications sent to Telegram. The command menu and bot description are set up in three languages; Telegram shows them in the user's app language.

## Rescheduling from the bot

```mermaid
sequenceDiagram
  autonumber
  actor U as Client
  participant B as Bot
  participant R as reschedule.service
  U->>B: /move or "Reschedule" button
  B-->>U: upcoming visits (callback mv:id)
  U->>B: picks a visit
  B->>R: free days for this master and service
  B-->>U: up to 9 days (callback md:id:date)
  U->>B: picks a day
  B->>R: free slots of that day
  B-->>U: up to 12 times (callback ms:id:epoch)
  U->>B: picks a time
  B->>R: rescheduleAppointment (owner check, lock, slot re-check)
  R-->>B: moved, status pending
  B-->>U: "Was / Now" message
  R->>R: site notification for the client
```

1. The "Reschedule" button in a reminder, in `/visits`, or the `/move` command.
2. The bot shows up to 9 upcoming days with free windows, then up to 12 time options.
3. The booking is moved with the same logic as on the site; the new time waits for confirmation and a site notification appears.

Only the client's own future booking in the "pending" or "confirmed" status can be moved. Buttons with someone else's or expired bookings change nothing.

## Reminders

```mermaid
flowchart TD
  c([Daily cron, CRON_SECRET checked]) --> ab[Auto-bookings: book the next visit<br/>for clients who turned it on]
  ab --> links[For every linked chat]
  links --> v{Visit tomorrow?}
  v -- yes --> claim1{reminder_log claim<br/>visit:id}
  claim1 -- new --> send1[Send reminder with buttons]
  claim1 -- already sent --> skip1[Skip]
  links --> due{Time to book again<br/>by the client's rhythm?}
  due -- yes --> claim2{reminder_log claim}
  claim2 -- new --> send2[Send booking hint]
  send1 --> blocked{Bot blocked by the user?}
  blocked -- yes --> unlink[Unlink the chat]
```

`reminder_log` makes the cron safe to retry: a reminder is claimed with an insert before it is sent, so a second run cannot send it again.

The daily cron `/api/cron/daily` (protected with `CRON_SECRET`) sends:
- a visit reminder one day ahead with "Reschedule", "Google Calendar" and "My bookings" buttons;
- a "time to book" hint based on the client's schedule;
- the auto-booking result.

## Setup
1. Vercel variables: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL` (https).
2. After deployment sign in as the administrator and run in the browser console:
   ```js
   fetch('/api/telegram/setup',{method:'POST'}).then(r=>r.json()).then(console.log)
   ```
   This registers the webhook and sets the command menu and bot description. `GET` on the same address shows the webhook state.

   The webhook must be subscribed to both `message` and `callback_query`; without the second one buttons in messages keep loading. The daily cron checks the address and the subscription and repairs them.
3. The bot avatar is set manually: @BotFather → `/setuserpic`.
