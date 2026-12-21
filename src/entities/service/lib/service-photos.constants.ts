// constant
export const SERVICE_PHOTOS: Record<string, string> = {
  "Facial massage": "face",
  "Classic back massage": "back",
  "Consultation with a master": "consult",
  "Anti-cellulite massage": "anticell",
  "Detailed musculoskeletal examination": "ora",
  "Physiotherapist consultation": "physio",
  "Aromatherapy relax": "aroma",
  "Sports massage": "sport",
  "Lymphatic drainage massage": "lymph",
  "Neck and shoulder massage": "neck",
  "Hot stone massage": "stones",
  "Honey massage": "honey",
  "Cupping massage": "cupping",
  "Foot massage": "foot",
  "Thai massage": "thai",
  "Head massage": "head",
};

export function servicePhoto(name: string) {
  return `/photos/services/${SERVICE_PHOTOS[name] ?? "back"}.jpg`;
}
