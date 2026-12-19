import { PhotoTile } from "./photo-tile.component";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";

// interface
type LandingHeroProps = {
  rating: number | null;
  reviewsTotal: number;
  mastersTotal: number;
  servicesTotal: number;
};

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
        <div className="grid grid-cols-2 grid-rows-[1fr_1fr] gap-4" aria-label="Інтер'єр центру">
          <PhotoTile name="hero-1.jpg" alt="Масажний кабінет" priority className="row-span-2 min-h-[26rem]" />
          <PhotoTile name="hero-2.jpg" alt="Зона відпочинку" priority className="min-h-[12rem]" />
          <PhotoTile name="hero-3.jpg" alt="Рецепція" priority className="min-h-[12rem]" />
        </div>
      </div>
    </section>
  );
}
