import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BadgeCheck, CalendarPlus, GraduationCap, MapPin, Star } from "lucide-react";
import { getMasterProfile, listMasterDirectory } from "@/entities/master";
import { listLocations } from "@/entities/location";
import { getMasterRatings } from "@/entities/review";
import { painFocusLabels, painFocusOptions, type PainFocus } from "@/shared/config/wellness.config";
import { cn } from "@/shared/lib/cn.util";
import { formatPrice } from "@/shared/lib/format.util";
import { LandingFooter, LandingHeader } from "@/widgets/landing";

// interface
type DirectoryProps = { city?: string; focus?: string; page?: string };

const PAGE = 12;

function years(n: number) {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  return `${n} ${teen ? "років" : last === 1 ? "рік" : last >= 2 && last <= 4 ? "роки" : "років"}`;
}

// page
export async function MastersDirectoryPage({ city, focus, page }: DirectoryProps) {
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
    return q ? `/masters?${q}` : "/masters";
  };
  // return
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <div className="space-y-2">
          <h1 className="page-title">Наші майстри</h1>
          <p className="text-muted">
            {all.length} майстрів у {location ? location.city : `${locations.length} містах`}. Оберіть свій біль — покажемо тих, хто
            з ним працює.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ city: undefined, page: 1 })} className={cn("chip-link", !location && "chip-active")}>
            Усі міста
          </Link>
          {locations.map((l) => (
            <Link key={l.id} href={link({ city: l.id, page: 1 })} className={cn("chip-link", location?.id === l.id && "chip-active")}>
              {l.city}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ focus: undefined, page: 1 })} className={cn("chip-link text-xs", !focusKey && "chip-active")}>
            Будь-який запит
          </Link>
          {painFocusOptions.map((f) => (
            <Link key={f} href={link({ focus: f, page: 1 })} className={cn("chip-link text-xs", focusKey === f && "chip-active")}>
              {painFocusLabels[f]}
            </Link>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="card text-center text-sm text-muted">За цими фільтрами майстрів немає. Спробуйте інше місто.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((m) => {
              const rating = ratings.get(m.id);
              return (
                <li key={m.id}>
                  <Link href={`/masters/${m.id}`} className="card flex h-full gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/masters/${m.id}/photo`} alt="" className="size-20 shrink-0 rounded-2xl object-cover" loading="lazy" />
                    <span className="min-w-0 space-y-1">
                      <span className="block font-semibold">{m.name}</span>
                      <span className="block text-sm text-muted">{m.specialty}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        {m.city && (
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" /> {m.city}
                          </span>
                        )}
                        {m.experienceYears > 0 && <span>{years(m.experienceYears)} досвіду</span>}
                        {rating && (
                          <span className="flex items-center gap-1 text-fg">
                            <Star className="size-3 fill-warn text-warn" /> {rating.average.toFixed(1)}
                          </span>
                        )}
                      </span>
                      <span className="flex flex-wrap gap-1 pt-1">
                        {m.painFocus.slice(0, 3).map((f) => (
                          <span key={f} className="rounded-full bg-soft px-2 py-0.5 text-[11px]">
                            {painFocusLabels[f as PainFocus] ?? f}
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
          <nav className="flex justify-center gap-1" aria-label="Сторінки">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={link({ page: n })} className={cn("chip-link min-w-9 justify-center", n === pageNo && "chip-active")}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </main>
      <LandingFooter />
    </>
  );
}

export async function MasterPublicPage({ id }: { id: string }) {
  const [master, ratings] = await Promise.all([getMasterProfile(id), getMasterRatings()]);
  if (!master || !master.active) notFound();
  const rating = ratings.get(id);
  // return
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        <Link href="/masters" className="text-sm text-brand">
          ← Усі майстри
        </Link>
        <section className="card grid gap-6 md:grid-cols-[220px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/masters/${id}/photo`} alt={master.name} className="aspect-square w-full rounded-2xl object-cover" />
          <div className="space-y-3">
            <div>
              <h1 className="page-title">{master.name}</h1>
              <p className="text-muted">{master.specialty}</p>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {master.city && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4 text-brand" /> {master.city}, {master.address}
                </span>
              )}
              {master.experienceYears > 0 && (
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="size-4 text-brand" /> {years(master.experienceYears)} досвіду
                </span>
              )}
              {rating && (
                <span className="flex items-center gap-1.5">
                  <Star className="size-4 fill-warn text-warn" /> {rating.average.toFixed(1)} · {rating.total} відгуків
                </span>
              )}
            </div>
            {master.bio && <p className="text-sm leading-relaxed">{master.bio}</p>}
            <div className="flex flex-wrap gap-2">
              {master.painFocus.map((f) => (
                <span key={f} className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-sm text-brand">
                  {painFocusLabels[f as PainFocus] ?? f}
                </span>
              ))}
            </div>
            <Link href={`/dashboard/book?master=${id}`} className="btn-primary">
              <CalendarPlus className="size-4" /> Записатися до майстра
            </Link>
          </div>
        </section>
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card space-y-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <GraduationCap className="size-5 text-brand" /> Освіта
            </h2>
            {master.education && <p className="text-sm">{master.education}</p>}
            {master.diploma && (
              <p className="text-sm">
                <span className="font-medium">Диплом:</span> {master.diploma.title}, {master.diploma.institution}, {master.diploma.year}
              </p>
            )}
            {!master.education && !master.diploma && <p className="text-sm text-muted">Майстер ще не додав освіту.</p>}
          </section>
          <section className="card space-y-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <Award className="size-5 text-brand" /> Сертифікати
            </h2>
            {master.certificates.length === 0 && <p className="text-sm text-muted">Сертифікатів ще немає.</p>}
            <ul className="space-y-2">
              {master.certificates.map((c, i) => (
                <li key={i} className="flex justify-between gap-3 text-sm">
                  <span>
                    {c.title}
                    <span className="block text-xs text-muted">{c.issuer}</span>
                  </span>
                  <span className="text-muted">{c.year}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className="card space-y-3">
          <h2 className="font-semibold">Процедури майстра</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {master.services.map((s) => (
              <li key={s.id} className="flex justify-between rounded-xl bg-soft px-3 py-2 text-sm">
                <span>{s.name}</span>
                <span className="text-muted">
                  {s.durationMin} хв · {formatPrice(s.price)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <LandingFooter />
    </>
  );
}
