import PhotoTileComponent, { } from "@/modules/landing/elements/photo-tile.component";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Leaf, Star } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps {
  rating: number | null;
  reviewsTotal: number;
  mastersTotal: number;
  servicesTotal: number;
}

// component
async function HeroSectionComponent({
  rating,
  reviewsTotal,
  mastersTotal,
  servicesTotal,
}: IProps) {
  const t = await getT();
  const stats = [
    mastersTotal > 0 && {
      value: String(mastersTotal),
      label: t("майстрів у 5 містах"),
    },
    servicesTotal > 0 && {
      value: String(servicesTotal),
      label: t("видів масажу"),
    },
    { value: "24/7", label: t("онлайн-запис") },
  ].filter(Boolean) as { value: string; label: string }[];
  // return
  return (
    <section className="relative overflow-hidden bg-[#1d4a3e] text-white">
      <div
        className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full border border-white/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-[20rem] rounded-full border border-white/10"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-40 -left-24 size-[22rem] rounded-full bg-white/[0.04]"
        aria-hidden
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-medium text-white/85">
            <Leaf className="size-3.5" /> {t("Масажний центр · онлайн-запис")}</span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
            {t("Дозвольте тілу")}{" "}
            <span className="italic text-[#f2c9a5]">{t("видихнути")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            {t("Оберіть масаж, свого майстра та зручний час за хвилину. Лише вільні слоти, нагадування про візит і вся історія ваших записів в одному місці.")}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/sign-up"
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-medium text-[#1d4a3e] transition hover:bg-[#f2c9a5]"
            >
              {t("Записатись")}{" "}<ArrowRight className="size-4" />
            </Link>
            <Link
              href="#services"
              className="inline-flex items-center justify-center rounded-full border border-white/30 px-7 py-3.5 font-medium text-white transition hover:bg-white/10"
            >
              {t("Переглянути послуги")}</Link>
          </div>
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
            {stats.map(({ value, label }) => (
              <div key={label}>
                <dt className="font-display text-3xl font-semibold">{t(value)}</dt>
                <dd className="text-xs text-white/60">{t(label)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div
          className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4 pb-6"
          aria-label={t("Процедури в центрі")}
        >
          <PhotoTileComponent
            name="hero-1.jpg"
            alt={t("Масаж спини")}
            priority
            className="row-span-2 min-h-[26rem] !rounded-b-3xl !rounded-t-[999px]"
          />
          <PhotoTileComponent
            name="hero-2.jpg"
            alt={t("Масаж плечей")}
            priority
            className="mt-10 min-h-[11rem] !rounded-3xl"
          />
          <PhotoTileComponent
            name="hero-3.jpg"
            alt={t("Масажна олія")}
            priority
            className="min-h-[11rem] !rounded-b-[999px] !rounded-t-3xl"
          />
          {rating !== null && (
            <div className="float-slow absolute -left-4 bottom-10 flex items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 text-fg shadow-lg sm:-left-10">
              <span className="flex size-10 items-center justify-center rounded-full bg-[#fbeedd]">
                <Star className="size-5 fill-warn text-warn" />
              </span>
              <span>
                <span className="block text-lg font-semibold leading-none">
                  {rating.toFixed(1)} {t("з 5")}</span>
                <span className="text-xs text-muted">
                  {reviewsTotal} {t("відгуків клієнтів")}</span>
              </span>
            </div>
          )}
          <div className="float-slower absolute -right-2 top-4 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-sm font-medium text-fg shadow-lg">
            <CalendarCheck className="size-4 text-brand" /> {t("Запис без дзвінків")}</div>
        </div>
      </div>
    </section>
  );
}

export default HeroSectionComponent;
