# Calma - massage center web system

Qualification work: automation of business processes and customer service at a massage center.

**Live site:** https://web-based-system-for-automating-bus.vercel.app

Calma covers the whole client journey: choosing a massage and a master, payment, Telegram reminders and a review after the visit.
The center owner manages the calendar, team, services, promo codes and shop, and sees analytics and an activity log.

## Contents

| Page | About |
|---|---|
| [Features](Features) | what Calma does for clients, masters, support and the owner |
| [Roles and Access](Roles-and-Access) | four roles, team invitations, server-side checks |
| [Architecture](Architecture) | stack, FSD layers, folder structure, code rules |
| [Database](Database) | tables, relations, integrity rules |
| [Security](Security) | threats and protections, where they live in code, known limits |
| [Encryption](Encryption) | field encryption scheme, keys and rotation |
| [Telegram Bot](Telegram-Bot) | commands, rescheduling, languages, setup |
| [Notifications and Email](Notifications-and-Email) | in-app notifications, email, Telegram |
| [Languages](Languages) | EN / UA / RU, how to add a translation |
| [Setup and Deployment](Setup-and-Deployment) | local run, environment variables, Vercel and Neon |
| [Testing and Quality](Testing-and-Quality) | unit and integration tests, CI, linting |
| [Backups](Backups) | daily database backup and restore |

## Stack in short
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · Neon Postgres · Better Auth · Resend / SMTP · Telegram Bot API · Vercel.
