# Calma — вебсистема масажного центру

Кваліфікаційна робота: автоматизація бізнес-процесів та обслуговування клієнтів масажного центру.
Next.js · TypeScript · Tailwind · Drizzle + Neon Postgres · Better Auth · Clerk · FSD.

## Запуск
```bash
npm install
neon deploy                  # створює .env.local зі змінними Neon
npm run db:push
npm run db:seed
npm run dev
```
## Актори
- **Клієнт** — реєстрація, запис до майстра, перенесення та скасування, промокоди, лист очікування, відгуки, лояльність.
- **Адміністратор** — підтвердження й завершення записів, календар, послуги, графік майстрів, промокоди, клієнти, аналітика.

Clerk необов'язковий: додайте `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` і `CLERK_SECRET_KEY`.
Тестові акаунти — у `scripts/seed.ts`.

## Скрипти
`dev`, `build`, `lint`, `typecheck`, `test` (unit), `test:db` (інтеграційні, потрібна БД), `check` (typecheck + lint + test), `db:push`, `db:seed`, `db:demo`.
CI (GitHub Actions) запускає typecheck, lint і unit-тести для кожного pull request.

## Документація
`docs/sprint-1/README.md` (групи вимог, діаграма пакетів), `docs/REPORT_PLAN.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SCREENSHOTS.md`.

## Git-процес
`main` — стабільна гілка; нові функції — `feature/<назва>`, виправлення — `fix/<назва>`; злиття через pull request.