import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BadgeCheck, CalendarPlus, GraduationCap, HeartHandshake, MapPin, MessageCircle, Quote, Sparkles, Star, Users } from "lucide-react";
import { listAvailableDays } from "@/features/book-appointment";
import { getMasterProfile, listMasterDirectory } from "@/entities/master";
import { listLocations } from "@/entities/location";
import { getMasterRatings, listMasterReviews } from "@/entities/review";
import { painFocusLabels, painFocusOptions, type PainFocus } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { formatPrice } from "@/shared/utils/format.util";
import { LandingFooter, LandingHeader } from "@/widgets/landing";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import type { TFunction } from "@/shared/i18n";

// interface
type DirectoryProps = { city?: string; focus?: string; page?: string; embedded?: boolean };

const PAGE = 12;

function years(n: number, t: TFunction) {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  return `${n} ${t(teen ? "років" : last === 1 ? "рік" : last >= 2 && last <= 4 ? "роки" : "років")}`;
}

// component
export async function MastersDirectoryPage({ city, focus, page, embedded }: DirectoryProps) {
  const base = embedded ? "/dashboard/masters" : "/masters";
  const t = await getT();
  const locations = await listLocations();
  const location = locations.find((l) => l.id === city);
  const focusKey = painFocusOptions.includes(focus as PainFocus) ? (focus as PainFocus) : undefined;
  const [all, ratings] = await Promise.all([listMasterDirectory({ locationId: location?.id, focus: focusKey }), getMasterRatings()]);
  const sorted = [...all].sort((a, b) => (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0) || b.experienceYears - a.experienceYears);
  const pageNo = Math.max(1, Number(page) || 1);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const visible = sorted.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const link = (next: Partial<{ city: string; focus: string; page: number }>) => {
    const params = new URLSearchParams();
    const c = "city" in next ? next.city : location?.id;
    const f = "focus" in next ? next.focus : focusKey;
    if (c) params.set("city", c);
    if (f) params.set("focus", f);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const q = params.toString();
    return q ? `${base}?${q}` : base;
  };
  // return
  return (
    <>
      {!embedded && <LandingHeader />}
      <main className={embedded ? "w-full space-y-6" : "mx-auto max-w-6xl space-y-6 px-4 py-10"}>
        <div className="space-y-2">
          <h1 className="page-title">{embedded ? t("Усі майстри") : t("Наші майстри")}</h1>
          <p className="text-muted">
            {all.length} {t("майстрів у")}{" "}{location ? location.city : t("{length} містах", { length: locations.length })}{t(". Оберіть свій біль — покажемо тих, хто з ним працює.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ city: undefined, page: 1 })} className={cn("chip-link", !location && "chip-active")}>
            {t("Усі міста")}</Link>
          {locations.map((l) => (
            <Link key={l.id} href={link({ city: l.id, page: 1 })} className={cn("chip-link", location?.id === l.id && "chip-active")}>
              {t(l.city)}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ focus: undefined, page: 1 })} className={cn("chip-link text-xs", !focusKey && "chip-active")}>
            {t("Будь-який запит")}</Link>
          {painFocusOptions.map((f) => (
            <Link key={f} href={link({ focus: f, page: 1 })} className={cn("chip-link text-xs", focusKey === f && "chip-active")}>
              {t(painFocusLabels[f])}
            </Link>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="card text-center text-sm text-muted">{t("За цими фільтрами майстрів немає. Спробуйте інше місто.")}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((m) => {
              const rating = ratings.get(m.id);
              return (
                <li key={m.id}>
                  <Link href={`/masters/${m.id}`} className="card flex h-full gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
                    <img src={`/api/masters/${m.id}/photo`} alt="" className="size-20 shrink-0 rounded-2xl object-cover" loading="lazy" />
                    <span className="min-w-0 space-y-1">
                      <span className="block font-semibold">{t(m.name)}</span>
                      <span className="block text-sm text-muted">{t(m.specialty)}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        {m.city && (
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" /> {t(m.city)}
                          </span>
                        )}
                        {m.experienceYears > 0 && <span>{years(m.experienceYears, t)} {t("досвіду")}</span>}
                        {rating && (
                          <span className="flex items-center gap-1 text-fg">
                            <Star className="size-3 fill-warn text-warn" /> {rating.average.toFixed(1)}
                          </span>
                        )}
                      </span>
                      <span className="flex flex-wrap gap-1 pt-1">
                        {m.painFocus.slice(0, 3).map((f) => (
                          <span key={f} className="rounded-full bg-soft px-2 py-0.5 text-[11px]">
                            {t(painFocusLabels[f as PainFocus] ?? f)}
                          </span>
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav className="flex justify-center gap-1" aria-label={t("Сторінки")}>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={link({ page: n })} className={cn("chip-link min-w-9 justify-center", n === pageNo && "chip-active")}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </main>
      {!embedded && <LandingFooter />}
    </>
  );
}

function dayChip(date: string, tag: string) {
  const d = new Date(`${date}T12:00:00`);
  return { weekday: d.toLocaleDateString(tag, { weekday: "short" }), day: d.getDate(), month: d.toLocaleDateString(tag, { month: "short" }) };
}

const firstVisit = [
  { title: "Коротка розмова", text: "Майстер розпитає, що турбує, чи були травми й що ви хочете отримати від сеансу." },
  { title: "Процедура у вашому темпі", text: "Силу тиску й інтенсивність можна змінювати в будь-який момент — просто скажіть про це." },
  { title: "Поради після сеансу", text: "Майстер підкаже, як закріпити результат: вправи, режим пиття, коли повторити візит." },
];

export async function MasterPublicPage({ id }: { id: string }) {
  const t = await getT();
  const locale = await getLocale();
  const [master, ratings, reviewList] = await Promise.all([getMasterProfile(id), getMasterRatings(), listMasterReviews(id)]);
  if (!master || !master.active) notFound();
  const rating = ratings.get(id);
  const mainService = master.services[0];
  const days = mainService ? (await listAvailableDays({ masterId: id, serviceId: mainService.id })).filter((d) => d.free > 0).slice(0, 7) : [];
  const firstName = master.name.split(" ")[0];
  const stats = [
    { icon: BadgeCheck, value: master.experienceYears > 0 ? years(master.experienceYears, t) : "—", label: t("досвіду") },
    { icon: Star, value: rating ? rating.average.toFixed(1) : t("нові"), label: rating ? t("{total} відгуків", { total: rating.total }) : t("відгуків ще немає") },
    { icon: Users, value: String(master.services.length), label: t("процедур") },
    { icon: Award, value: String(master.certificates.length), label: t("сертифікатів") },
  ];
  const timeline = [
    ...(master.diploma ? [{ year: master.diploma.year, title: master.diploma.title, note: master.diploma.institution, kind: "Диплом" }] : []),
    ...master.certificates.map((c) => ({ year: c.year, title: c.title, note: c.issuer, kind: "Сертифікат" })),
  ].sort((a, b) => b.year - a.year);
  // return
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <Link href="/masters" className="text-sm text-brand">
          {t("← Усі майстри")}</Link>
        <section className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <div className="space-y-4">
            <img src={`/api/masters/${id}/photo`} alt={t(master.name)} className="aspect-[4/5] w-full rounded-3xl object-cover shadow-sm" />
            <Link href={`/dashboard/book?master=${id}`} className="btn-primary h-12 w-full justify-center">
              <CalendarPlus className="size-4" /> {t("Записатися до майстра")}</Link>
            {master.city && (
              <p className="flex items-start gap-2 rounded-2xl bg-soft p-3 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand" /> {t(master.city)}, {t(master.address)}
              </p>
            )}
          </div>
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-brand">{t(master.specialty)}</p>
              <h1 className="font-display text-4xl font-semibold tracking-tight">{t(master.name)}</h1>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="rounded-2xl border border-border bg-surface p-4">
                  <Icon className="size-4 text-brand" />
                  <dt className="mt-2 text-xl font-semibold">{t(value)}</dt>
                  <dd className="text-xs text-muted">{t(label)}</dd>
                </div>
              ))}
            </dl>
            {master.bio && (
              <blockquote className="relative rounded-3xl bg-soft p-6">
                <Quote className="absolute right-5 top-5 size-8 text-brand/20" aria-hidden />
                <p className="text-sm font-medium text-brand">{t("Кілька слів від майстра")}</p>
                <p className="mt-2 leading-relaxed">{t(master.bio)}</p>
              </blockquote>
            )}
            {master.painFocus.length > 0 && (
              <div>
                <h2 className="mb-2 flex items-center gap-2 font-semibold">
                  <HeartHandshake className="size-5 text-brand" /> {t("З чим")}{" "}{t(firstName)} {t("допомагає найчастіше")}</h2>
                <div className="flex flex-wrap gap-2">
                  {master.painFocus.map((f) => (
                    <span key={f} className="rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-sm text-brand">
                      {t(painFocusLabels[f as PainFocus] ?? f)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <section className="rounded-3xl border border-border bg-surface p-5">
              <h2 className="font-semibold">{t("Найближчі вільні дні")}{mainService ? ` · ${t(mainService.name)}` : ""}</h2>
              {days.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t("Найближчим часом вільних місць немає — перегляньте інших майстрів або зазирніть пізніше.")}</p>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {days.map(({ date, free }) => {
                    const chip = dayChip(date, localeTags[locale]);
                    return (
                      <Link
                        key={date}
                        href={`/dashboard/book?master=${id}&service=${mainService!.id}&date=${date}`}
                        className="flex flex-col items-center rounded-2xl border border-border px-2 py-2.5 text-center transition hover:border-brand hover:bg-soft"
                      >
                        <span className="text-xs uppercase text-muted">{t(chip.weekday)}</span>
                        <span className="text-lg font-semibold leading-tight">{chip.day}</span>
                        <span className="text-xs text-muted">{t(chip.month)}</span>
                        <span className="mt-1 text-[11px] font-medium text-brand">{free} {t("вільно")}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="card space-y-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-5 text-brand" /> {t("Як пройде ваш перший візит")}</h2>
            <ol className="space-y-4">
              {firstVisit.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white dark:text-bg">{index + 1}</span>
                  <span>
                    <span className="block font-medium">{t(step.title)}</span>
                    <span className="block text-sm text-muted">{t(step.text)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card space-y-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <GraduationCap className="size-5 text-brand" /> {t("Освіта та кваліфікація")}</h2>
            {master.education && <p className="text-sm">{t(master.education)}</p>}
            {timeline.length === 0 && !master.education && <p className="text-sm text-muted">{t("Майстер ще не додав освіту.")}</p>}
            <ul className="relative space-y-4 border-l border-border pl-5">
              {timeline.map((item, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-brand" />
                  <p className="text-xs text-muted">
                    {item.year} · {t(item.kind)}
                  </p>
                  <p className="text-sm font-medium">{t(item.title)}</p>
                  <p className="text-xs text-muted">{t(item.note)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">{t("Процедури майстра")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {master.services.map((s) => (
              <li key={s.id}>
                <Link href={`/dashboard/book?master=${id}&service=${s.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-3 text-sm transition hover:ring-2 hover:ring-brand/30">
                  <span className="font-medium">{t(s.name)}</span>
                  <span className="shrink-0 text-muted">
                    {s.durationMin} {t("хв ·")}{" "}{formatPrice(s.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <MessageCircle className="size-5 text-brand" /> {t("Відгуки про")}{" "}{t(firstName)}
          </h2>
          {reviewList.filter((r) => r.comment).length === 0 ? (
            <p className="text-sm text-muted">{t("Відгуків із коментарями поки немає. Залишити відгук можна після завершеного візиту.")}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviewList
                .filter((r) => r.comment)
                .map((r) => (
                  <figure key={r.id} className="card space-y-3">
                    <div className="flex gap-0.5" aria-label={t("Оцінка {rating} з 5", { rating: r.rating })}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={i < r.rating ? "size-4 fill-warn text-warn" : "size-4 text-border"} />
                      ))}
                    </div>
                    <blockquote className="text-sm leading-relaxed">{r.comment}</blockquote>
                    <figcaption className="text-xs text-muted">{r.createdAt.toLocaleDateString(localeTags[locale], { month: "long", year: "numeric" })}</figcaption>
                  </figure>
                ))}
            </div>
          )}
        </section>
      </main>
      <LandingFooter />
    </>
  );
}
