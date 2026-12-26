# SEO and Speed

## What search engines see
| Page | Address | Indexed |
|---|---|---|
| Home, masters, master profile, partners, privacy | `/...`, `/uk/...`, `/ru/...` | yes |
| Masters of one city | `/masters?city=<id>` | yes, own title |
| Masters filtered by pain | `/masters?focus=<key>` | the canonical address points to the list without this filter |
| Sign in, sign up, password pages | `/sign-in` and others | no (`noindex`) |
| Dashboard and API | `/dashboard`, `/api` | closed in `robots.txt`, except photos of masters |
| Preview deployments on Vercel | any | closed completely |

- Titles, descriptions, canonical and `hreflang` links, Open Graph and Twitter cards come from one place: `src/shared/services/seo/page-meta.util.ts`. A page only gives its path, title and description through `publicMeta()`.
- `app/sitemap.ts` lists every public page, city and active master in three languages. `app/robots.ts` points to it.
- Preview pictures for messengers: `public/og/{en,uk,ru}.jpg`, 1200 x 630.
- Structured data: `WebSite`, `FAQPage` on the home page and `BreadcrumbList` on a master profile.
- Calma is an educational project, so the pages do **not** declare a local business, addresses or star ratings in structured data. If a real centre uses the site, add `HealthAndBeautyBusiness` with its real address, phone and hours.

## Speed
- The browser gets one dictionary instead of three.
- Clerk is included in the build only when its key is set.
- Public photos go through `next/image`: AVIF or WebP, the size of the screen, lazy loading below the first screen. Uploaded photos of masters are served as they are, so a new photo is visible at once.
- Home page data is cached for 60 seconds (`src/modules/landing/landing.service.ts`), so a price or a review changes there within a minute.
- Static photos are cached by the browser for a week.
- Sections that appear on scroll are visible without JavaScript too.

Lighthouse, mobile, local production build, 26 December 2026:

| Page | Downloaded before | After | Performance after |
|---|---|---|---|
| Home | 757 KiB | 340 KiB | 94 |
| Master profile | 564 KiB | 322 KiB | 100 |
| Partners | 1136 KiB | 514 KiB | 100 |
| Sign in | 501 KiB | 288 KiB | 100 |

Accessibility, best practices and SEO are 100 on the indexed pages. Sign in has a lower SEO score because it is closed from indexing on purpose. The local build has no web fonts, so the numbers on the site itself are a little different.

## After a deployment
1. `NEXT_PUBLIC_APP_URL` must be the main address of the site: canonical links and the sitemap use it.
2. Add the site to Google Search Console and submit `/sitemap.xml`.
