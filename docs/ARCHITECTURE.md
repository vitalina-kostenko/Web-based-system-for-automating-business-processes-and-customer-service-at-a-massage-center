# Архітектура (Feature-Sliced Design)

`app/` у корені — лише маршрути Next.js (тонкі обгортки). Шари FSD лежать у `src/`.
Імпорти йдуть тільки вниз: `app → views → widgets → features → entities → shared`.

```
app/                 маршрути Next.js (page, layout, route handlers)
proxy.ts             Clerk-проксі (активний лише з ключами)
src/
  app/               провайдери (теми, Clerk), глобальні стилі
  modules/             сторінки (*.page.tsx) — аналог FSD "pages"
  widgets/           app-shell, landing, appointments-list, next-visit, loyalty-card,
                     notification-bell, day-calendar, stats-grid, revenue-chart, analytics-bars
  features/          auth, edit-profile, toggle-theme, book-appointment, reschedule-appointment,
                     join-waitlist, leave-review, read-notifications, manage-appointment,
                     manage-service, manage-schedule, manage-promo
  entities/          appointment, service, master, loyalty, promo, notification, review, waitlist
  shared/            ui, lib (db, auth, utils), config (site, roles)
```

Межі шарів перевіряє ESLint (`no-restricted-imports` в `eslint.config.mjs`): імпорт із вищого шару
або в обхід публічного API слайса (`index.ts`, а для клієнтських компонентів `client.ts`) — помилка лінтера.
Діаграма пакетів і групи вимог: `docs/sprint-1/README.md`.

## Іменування
`*.component.tsx`, `*.page.tsx`, `*.actions.ts` (server actions), `*.queries.ts`, `*.types.ts`, `*.util.ts`, `*.config.ts`, `*.service.ts`, `*.client.ts`, `*.schema.ts`.
Кожен блок UI < 500 рядків, дрібні частини — окремі компоненти. Коментарі в коді лише `// interface`, `// component`, `// page`, `// return`.

## Автентифікація
- **Better Auth** — email/пароль, сесії в БД, ролі (`client`/`admin`).
- **Clerk** — додатковий вхід (вмикається ключами в `.env.local`).
- `getSessionUser()` об'єднує обидва джерела; `requireUser/requireAdmin` захищають сторінки та server actions.
- Два актори — `client` і `admin` (`shared/constants/roles.constants.ts`); весь розділ `/dashboard/admin` закрито `requireAdmin()` у спільному layout.

## Безпека
Хешування паролів і rate limit — Better Auth; zod-валідація всіх server actions; повторна серверна перевірка слота в транзакції з `pg_advisory_xact_lock` на майстра (немає подвійного бронювання); машина станів запису (`status.util.ts`); перевірка ролі та власника запису; ізоляція даних за `user_id`.

## Алгоритм слотів
`entities/appointment/lib/slots.util.ts`: перебір кроків 30 хв у робочих годинах, відсікання слотів у минулому, за межами дня та тих, що перетинаються з зайнятими інтервалами майстра. Складність O(S·B).
