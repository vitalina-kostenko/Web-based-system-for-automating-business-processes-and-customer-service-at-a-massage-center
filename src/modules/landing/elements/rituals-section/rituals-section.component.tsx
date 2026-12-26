import Image from "next/image";
import { getT } from "@/shared/i18n/get-t.server";
import { TILES } from "@/modules/landing/elements/rituals-section/rituals-section.constants";

// component
const RitualsSectionComponent = async () => {
  const t = await getT();

  // return
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium text-brand">{t("Atmosphere")}</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("A place you want to return to")}</h2>
        <p className="text-muted">
          {t("Every visit is a small ritual: light, scent, the warmth of hands and time just for you.")}</p>
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TILES.map((tile, i) => (
          <li
            key={tile.src}
            className={`group relative aspect-[4/5] overflow-hidden rounded-3xl bg-soft ${i % 2 === 1 ? "lg:mt-12" : ""}`}
          >
            <Image
              src={tile.src}
              alt=""
              fill
              sizes="(min-width: 1152px) 268px, (min-width: 1024px) 24vw, 48vw"
              className="object-cover transition duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/92 p-3.5 text-fg shadow-sm backdrop-blur-sm transition duration-500 group-hover:-translate-y-1">
              <p className="text-sm font-semibold">{t(tile.title)}</p>
              <p className="mt-0.5 hidden text-xs text-muted sm:block">
                {t(tile.text)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RitualsSectionComponent;
