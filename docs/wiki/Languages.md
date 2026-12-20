# Languages

Three languages: **English (default)**, Ukrainian and Russian. The EN / UA / RU switcher is in the header, on the sign-in pages and in the dashboard; the choice is stored in the `calma-locale` cookie.

## How it works
- The translation key is the Ukrainian text: `t("Мої записи")`.
- Dictionaries: `src/shared/i18n/dictionaries/en.dictionary.ts` and `ru.dictionary.ts`. Ukrainian needs no dictionary.
- Variables: `t("Масажі, які виконує {name}", { name })`.
- Server: `await getT()` from `@/shared/i18n/get-t.server`; client: `useT()` and `useLocale()`.
- Dates are formatted with `localeTags[locale]` (`en-US`, `uk-UA`, `ru-RU`).
- When a translation is missing, the Ukrainian text is shown.

## Rules
- Text kept in React state or in the database is not translated in advance: it is translated when shown.
- Service names and master names also have dictionary entries.

## Telegram
The bot has its own language (see [Telegram Bot](Telegram-Bot)), independent of the site language.
