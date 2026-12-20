// constant
const FEMALE_COUNT = 13;
const MALE_COUNT = 12;
const MALE_NAMES_ENDING_IN_A = new Set(["ілля", "микита", "лука", "хома", "мирон"]);

// utils
export function isFemaleName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  if (MALE_NAMES_ENDING_IN_A.has(first)) return false;
  return /[ая]$/.test(first);
}

// Stable stock portrait for masters without an uploaded photo; gender is taken from the first name.
export function stockPortraitPath(id: string, fullName: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const female = isFemaleName(fullName);
  const count = female ? FEMALE_COUNT : MALE_COUNT;
  return `/photos/masters/${female ? "f" : "m"}${(hash % count) + 1}.jpg`;
}
