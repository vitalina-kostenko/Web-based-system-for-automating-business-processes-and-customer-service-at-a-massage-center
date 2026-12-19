export function formatPrice(value: number) {
  return `${value.toLocaleString("uk-UA")} ₴`;
}

export function formatDateTime(date: Date) {
  return date.toLocaleString("uk-UA", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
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

export function formatLongDate(date: Date) {
  return date.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" });
}
