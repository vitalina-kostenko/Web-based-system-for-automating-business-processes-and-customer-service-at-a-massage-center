# Languages

Three languages: **English (default)**, Ukrainian and Russian. The EN / UA / RU switcher is in the header, on the sign-in pages and in the dashboard; the choice is stored in the `calma-locale` cookie.

## How it works
- The translation key is the English text: `t("My appointments")`. English is the default, so code, enums and statuses contain no Cyrillic.
- Dictionaries live in `src/shared/i18n/dictionaries`: `uk.dictionary.ts` (English key to Ukrainian, split into `uk/part-N.dictionary.ts`), `ru.dictionary.ts` (English key to Russian) and `en.dictionary.ts` (legacy Ukrainian database and seed values to English).
- Variables: `t("Massages performed by {name}", { name })`.
- Some Ukrainian forms depend on grammar, so a key can carry a disambiguation suffix, for example `"days (few)"`, `"Cancelled (plural)"`, `"Active (feminine)"`. The English dictionary maps these back to clean English.
- Server: `await getT()` from `@/shared/i18n/get-t.server`; client: `useT()` and `useLocale()`. Emails and Telegram messages use `makeT(locale)` with the recipient's locale.
- Dates are formatted with `localeTags[locale]` (`en-US`, `uk-UA`, `ru-RU`).
- When a translation is missing, the English key is shown.

## Rules
- Cyrillic is allowed only inside `src/shared/i18n/**` (dictionaries and `cyrillic.constants.ts` with language names and name endings). ESLint (`no-restricted-syntax` in `eslint.config.mjs`) fails on Cyrillic in any other file under `app/` and `src/`. Seed data and test names in `scripts/` are the only other exception.
- Text kept in React state or in the database is not translated in advance: it is translated when shown.
- Service names and master names also have dictionary entries.

## Telegram
The bot has its own language (see [Telegram Bot](Telegram-Bot)), independent of the site language.
