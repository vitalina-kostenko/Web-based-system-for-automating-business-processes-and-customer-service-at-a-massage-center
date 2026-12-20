// constant
export const SERVICE_PHOTOS: Record<string, string> = {
  "Масаж обличчя": "face",
  "Класичний масаж спини": "back",
  "Консультація з майстром": "consult",
  "Антицелюлітний масаж": "anticell",
  "Детальне обстеження опорно-рухового апарату": "ora",
  "Консультація фізичного терапевта": "physio",
  "Релакс з ароматерапією": "aroma",
  "Спортивний масаж": "sport",
  "Лімфодренажний масаж": "lymph",
  "Масаж шийно-комірцевої зони": "neck",
  "Масаж гарячим камінням": "stones",
  "Медовий масаж": "honey",
  "Баночний масаж": "cupping",
  "Масаж стоп": "foot",
  "Тайський масаж": "thai",
  "Масаж голови": "head",
};

export function servicePhoto(name: string) {
  return `/photos/services/${SERVICE_PHOTOS[name] ?? "back"}.jpg`;
}
