# Архітектура (Feature-Sliced Design)

`app/` у корені - лише маршрути Next.js (тонкі обгортки). Шари FSD лежать у `src/`.
Імпорти йдуть тільки вниз: `app → modules → widgets → features → entities → shared`.

```
app/                 маршрути Next.js; групи (public), (auth), (dashboard) з лейаутами через AppLayout
src/
  app/               провайдери, глобальні стилі
  modules/           одна сторінка = один модуль (*.page.tsx) + elements/ для її частин; layout (AppLayout)
  widgets/           лише header, footer, sidebar
  features/          дії користувача, один компонент на файл (ui/, api/, lib/, model/)
  entities/          предметна область: appointment, master, user, service, wallet, promo, telegram ...
  shared/
    ui/              примітиви дизайну: Card, PageTitle, TableHead, Badge, Select, DatePicker ...
    components/      складені компоненти: StatsGrid, EmptyState, AuthCard, FormMessage
    interfaces/      типи, які використовують кілька слайсів: ActionResult, ActionMessage, ReviewView ...
    models, services, i18n, utils, constants
```

Межі шарів перевіряє ESLint (`no-restricted-imports` в `eslint.config.mjs`): імпорт із вищого шару
або в обхід публічного API слайса (`index.ts`, а для клієнтських компонентів `client.ts`) — помилка лінтера.
Діаграма пакетів і групи вимог: `docs/sprint-1/README.md`.

## Іменування
Компоненти `XComponent` з `export default` (в `index.ts`: `export { default as XComponent }`), пропси `interface IProps`, спільні об'єктні типи `interface IName`, хуки `useName` у `*.hook.ts`, константи `UPPER_SNAKE_CASE`. Винятки: примітиви `shared/ui` (`Card`, `Badge`, `Select`). Усі імпорти через `@/`.
`*.component.tsx`, `*.page.tsx`, `*.actions.ts` (server actions), `*.queries.ts`, `*.types.ts`, `*.util.ts`, `*.config.ts`, `*.service.ts`, `*.client.ts`, `*.schema.ts`.
Жоден файл не довший за 700 рядків, повторювана розмітка будується через `map` з масиву констант. Коментарі в коді лише маркери `// interface`, `// constant`, `// utils`, `// hook`, `// component`, `// return`.

## Автентифікація
- **Better Auth** — email/пароль, сесії в БД, ролі (`client`/`admin`).
- **Clerk** — додатковий вхід (вмикається ключами в `.env.local`).
- `getSessionUser()` об'єднує обидва джерела; `requireUser/requireAdmin` захищають сторінки та server actions.
- Два актори — `client` і `admin` (`shared/constants/roles.constants.ts`); весь розділ `/dashboard/admin` закрито `requireAdmin()` у спільному layout.

## Безпека
Хешування паролів і rate limit — Better Auth; zod-валідація всіх server actions; повторна серверна перевірка слота в транзакції з `pg_advisory_xact_lock` на майстра (немає подвійного бронювання); машина станів запису (`status.util.ts`); перевірка ролі та власника запису; ізоляція даних за `user_id`.

## Алгоритм слотів
`entities/appointment/lib/slots.util.ts`: перебір кроків 30 хв у робочих годинах, відсікання слотів у минулому, за межами дня та тих, що перетинаються з зайнятими інтервалами майстра. Складність O(S·B).
