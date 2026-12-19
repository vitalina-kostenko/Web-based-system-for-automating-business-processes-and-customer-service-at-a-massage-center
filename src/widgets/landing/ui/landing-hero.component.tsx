import Link from "next/link";
import { ArrowRight, CalendarCheck, Clock, Star } from "lucide-react";

// interface
type LandingHeroProps = {
  rating: number | null;
  reviewsTotal: number;
  mastersTotal: number;
  servicesTotal: number;
};

const sampleSlots = ["10:00", "11:30", "13:00", "15:30", "17:00", "18:30"];

// component
export function LandingHero({ rating, reviewsTotal, mastersTotal, servicesTotal }: LandingHeroProps) {
  const stats = [
    rating !== null && { value: rating.toFixed(1), label: `оцінка · ${reviewsTotal} відгуків`, star: true },
    mastersTotal > 0 && { value: String(mastersTotal), label: "майстрів" },
    servicesTotal > 0 && { value: String(servicesTotal), label: "послуг" },
    { value: "24/7", label: "онлайн-запис" },
  ].filter(Boolean) as { value: string; label: string; star?: boolean }[];
  // return
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-24 top-10 -z-10 size-[420px] rounded-[58%_42%_63%_37%/45%_55%_45%_55%] bg-brand/10 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -left-20 bottom-0 -z-10 size-[300px] rounded-[40%_60%_35%_65%/55%_45%_55%_45%] bg-accent/15 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--soft),transparent)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <span className="badge bg-soft text-brand">Масажний центр · онлайн-запис 24/7</span>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-6xl">Спокій і відновлення в кілька кліків</h1>
          <p className="mt-5 max-w-xl text-muted">
            Оберіть послугу, свого майстра та зручний час. Система покаже лише вільні слоти, нагадає про візит і збереже
            історію ваших записів.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/sign-up" className="btn-primary h-12 px-6">
              Записатись <ArrowRight className="size-4" />
            </Link>
            <Link href="#services" className="btn-outline h-12 px-6">
              Переглянути послуги
            </Link>
          </div>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-5 border-t border-border pt-6">
            {stats.map(({ value, label, star }) => (
              <div key={label}>
                <dt className="flex items-center gap-1 text-2xl font-semibold">
                  {value}
                  {star && <Star className="size-4 fill-warn text-warn" />}
                </dt>
                <dd className="text-xs text-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="card relative space-y-4 p-6 shadow-lg" aria-label="Приклад вибору часу запису">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CalendarCheck className="size-4 text-brand" /> Запис за 3 кроки
          </div>
          <ol className="space-y-2 text-sm">
            <li className="flex items-center gap-3 rounded-xl bg-soft px-3 py-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand text-xs text-white dark:text-bg">1</span>
              Послуга і тривалість
            </li>
            <li className="flex items-center gap-3 rounded-xl bg-soft px-3 py-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand text-xs text-white dark:text-bg">2</span>
              Ваш майстер
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-border px-3 py-2">
              <span className="flex size-6 items-center justify-center rounded-full border border-brand text-xs text-brand">3</span>
              Вільний час
            </li>
          </ol>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs text-muted">
              <Clock className="size-3.5" /> Приклад: вільні слоти
            </p>
            <div className="grid grid-cols-3 gap-2">
              {sampleSlots.map((slot, i) => (
                <span
                  key={slot}
                  className={
                    i === 2
                      ? "rounded-lg bg-brand py-2 text-center text-sm font-medium text-white dark:text-bg"
                      : "rounded-lg border border-border py-2 text-center text-sm"
                  }
                >
                  {slot}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
