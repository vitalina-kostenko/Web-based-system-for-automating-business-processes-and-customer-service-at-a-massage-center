// constant
// Thematic stock photo per service (public/photos/services). Keyed by service name, with a neutral fallback.
export const servicePhotos: Record<string, string> = {
  "Масаж обличчя": "face",
  "Класичний масаж спини": "back",
  "Консультація з майстром": "consult",
  "Антицелюлітний масаж": "anticell",
  "Детальне обстеження опорно-рухового апарату": "ora",
  "Консультація фізичного терапевта": "physio",
  "Релакс з ароматерапією": "aroma",
  "Спортивний масаж": "sport",
};

export function servicePhoto(name: string) {
  return `/photos/services/${servicePhotos[name] ?? "back"}.jpg`;
}
