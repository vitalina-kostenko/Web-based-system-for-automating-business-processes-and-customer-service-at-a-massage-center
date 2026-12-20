// utils
export function dayChip(date: string, tag: string) {
  const d = new Date(`${date}T12:00:00`);
  return { weekday: d.toLocaleDateString(tag, { weekday: "short" }), day: d.getDate(), month: d.toLocaleDateString(tag, { month: "short" }) };
}

// constant
export const FIRST_VISIT_STEPS = [
  { title: "Коротка розмова", text: "Майстер розпитає, що турбує, чи були травми й що ви хочете отримати від сеансу." },
  { title: "Процедура у вашому темпі", text: "Силу тиску й інтенсивність можна змінювати в будь-який момент - просто скажіть про це." },
  { title: "Поради після сеансу", text: "Майстер підкаже, як закріпити результат: вправи, режим пиття, коли повторити візит." },
];
