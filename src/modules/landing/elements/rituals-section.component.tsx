import { getT } from "@/shared/i18n/get-t.server";// constant
const TILES = [
  {
    src: "/photos/ritual-1.jpg",
    title: "Масла для кожного запиту",
    text: "Підбираємо аромат і текстуру під вашу шкіру та настрій",
  },
  {
    src: "/photos/ritual-2.jpg",
    title: "Ритуал починається з ароматів",
    text: "Тепле масло і м'яке світло налаштовують на відпочинок",
  },
  {
    src: "/photos/ritual-3.jpg",
    title: "Догляд, який відчувається",
    text: "Натуральні засоби, що доповнюють роботу майстра",
  },
  {
    src: "/photos/ritual-4.jpg",
    title: "Руки, що знають свою справу",
    text: "Техніка, яка знімає напругу, а не просто розслабляє",
  },
];

// component
async function RitualsSectionComponent() {
  const t = await getT();
  // return
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium text-brand">{t("Атмосфера")}</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("Місце, куди хочеться повертатися")}</h2>
        <p className="text-muted">
          {t("Кожен візит - це невеликий ритуал: світло, аромат, тепло рук і час лише для вас.")}</p>
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TILES.map((tile, i) => (
          <li
            key={tile.src}
            className={`group relative aspect-[4/5] overflow-hidden rounded-3xl bg-soft ${i % 2 === 1 ? "lg:mt-12" : ""}`}
          >
            <img
              src={tile.src}
              alt={t(tile.title)}
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110"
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
}

export default RitualsSectionComponent;
