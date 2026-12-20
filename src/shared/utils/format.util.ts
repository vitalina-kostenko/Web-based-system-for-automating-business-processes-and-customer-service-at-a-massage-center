export function formatPrice(value: number) {
  return `${value.toLocaleString("uk-UA")} ₴`;
}

export function formatDateTime(date: Date, tag = "uk-UA") {
  return date.toLocaleString(tag, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(date: Date, tag = "uk-UA") {
  return date.toLocaleTimeString(tag, { hour: "2-digit", minute: "2-digit" });
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export function formatLongDate(date: Date, tag = "uk-UA") {
  return date.toLocaleDateString(tag, { weekday: "long", day: "numeric", month: "long" });
}
