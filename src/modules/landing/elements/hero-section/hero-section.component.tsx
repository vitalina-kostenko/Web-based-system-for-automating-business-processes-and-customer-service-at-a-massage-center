import type { FC } from "react";
import PhotoTileComponent, { } from "@/modules/landing/elements/photo-tile/photo-tile.component";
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
const HeroSectionComponent: FC<Readonly<IProps>> = async (props) => {
  const { rating, reviewsTotal, mastersTotal, servicesTotal, } = props;
  const t = await getT();

  const stats = [
    mastersTotal > 0 && {
      value: String(mastersTotal),
      label: t("masters in 5 cities"),
    },
    servicesTotal > 0 && {
      value: String(servicesTotal),
      label: t("types of massage"),
    },
    { value: "24/7", label: t("online booking") },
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
            <Leaf className="size-3.5" /> {t("Massage centre · online booking")}</span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
            {t("Let your body")}{" "}
            <span className="italic text-[#f2c9a5]">{t("exhale")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            {t("Choose a massage, your master and a convenient time in a minute. Only free slots, visit reminders and the whole history of your bookings in one place.")}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/sign-up"
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-medium text-[#1d4a3e] transition hover:bg-[#f2c9a5]"
            >
              {t("Book now")}{" "}<ArrowRight className="size-4" />
            </Link>
            <Link
              href="#services"
              className="inline-flex items-center justify-center rounded-full border border-white/30 px-7 py-3.5 font-medium text-white transition hover:bg-white/10"
            >
              {t("View services")}</Link>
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
          aria-label={t("Treatments at the center")}
        >
          <PhotoTileComponent
            name="hero-1.jpg"
            alt={t("Back massage")}
            priority
            className="row-span-2 min-h-[26rem] !rounded-b-3xl !rounded-t-[999px]"
          />
          <PhotoTileComponent
            name="hero-2.jpg"
            alt={t("Shoulder massage")}
            priority
            className="mt-10 min-h-[11rem] !rounded-3xl"
          />
          <PhotoTileComponent
            name="hero-3.jpg"
            alt={t("Massage oil")}
            priority
            className="min-h-[11rem] !rounded-b-[999px] !rounded-t-3xl"
          />
          {rating !== null && (
            <div className="float-slow absolute -left-4 bottom-10 flex items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 text-[#1f2d2a] shadow-lg sm:-left-10">
              <span className="flex size-10 items-center justify-center rounded-full bg-[#fbeedd]">
                <Star className="size-5 fill-[#c27c1e] text-[#c27c1e]" />
              </span>
              <span>
                <span className="block text-lg font-semibold leading-none">
                  {rating.toFixed(1)} {t("out of 5")}</span>
                <span className="text-xs text-[#556562]">
                  {reviewsTotal} {t("client reviews")}</span>
              </span>
            </div>
          )}
          <div className="float-slower absolute -right-2 top-4 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-sm font-medium text-[#1f2d2a] shadow-lg">
            <CalendarCheck className="size-4 text-[#2f705c]" /> {t("Booking without calls")}</div>
        </div>
      </div>
    </section>
  );
};

export default HeroSectionComponent;
