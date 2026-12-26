import { FEMININE_NAME_ENDING, MALE_NAMES_ENDING_IN_A } from "@/shared/i18n/cyrillic.constants";

// constant
const FEMALE_COUNT = 13;
const MALE_COUNT = 12;

// utils
export function isFemaleName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  if (MALE_NAMES_ENDING_IN_A.has(first)) return false;

  return FEMININE_NAME_ENDING.test(first);
}

export function stockPortraitPath(id: string, fullName: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const female = isFemaleName(fullName);
  const count = female ? FEMALE_COUNT : MALE_COUNT;

  return `/photos/masters/${female ? "f" : "m"}${(hash % count) + 1}.jpg`;
}

export function masterPhotoSrc(master: { id: string; name: string; hasPhoto: boolean }) {
  return master.hasPhoto ? `/api/masters/${master.id}/photo` : stockPortraitPath(master.id, master.name);
}
