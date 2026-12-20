# Telegram Bot

The bot sends reminders and lets clients manage bookings right in the chat. To connect: dashboard → "Reminders" → "Connect Telegram".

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
1. The "Reschedule" button in a reminder, in `/visits`, or the `/move` command.
2. The bot shows up to 9 upcoming days with free windows, then up to 12 time options.
3. The booking is moved with the same logic as on the site; the new time waits for confirmation and a site notification appears.

Only the client's own future booking in the "pending" or "confirmed" status can be moved. Buttons with someone else's or expired bookings change nothing.

## Reminders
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
3. The bot avatar is set manually: @BotFather → `/setuserpic`.
