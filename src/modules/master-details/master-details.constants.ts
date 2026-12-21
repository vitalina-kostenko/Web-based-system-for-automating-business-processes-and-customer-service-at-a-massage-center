// utils
export function dayChip(date: string, tag: string) {
  const d = new Date(`${date}T12:00:00`);

  return { weekday: d.toLocaleDateString(tag, { weekday: "short" }), day: d.getDate(), month: d.toLocaleDateString(tag, { month: "short" }) };
}

// constant
export const FIRST_VISIT_STEPS = [
  { title: "A short conversation", text: "The master will ask what bothers you, whether you have had injuries and what you want from the session." },
  { title: "A treatment at your pace", text: "The pressure and intensity can be changed at any moment: just say so." },
  { title: "Advice after the session", text: "The master will tell you how to keep the result: exercises, hydration, when to repeat the visit." },
];
