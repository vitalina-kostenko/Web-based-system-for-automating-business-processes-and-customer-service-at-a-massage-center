// interface
type Day = { weekday: number; startMin: number; endMin: number };

const days = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const order = [1, 2, 3, 4, 5, 6, 0];

const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// "Пн-Пт" для суцільного проміжку, інакше дні через кому
export function summarizeSchedule(schedule: Day[]) {
  if (!schedule.length) return null;
  const sorted = order.filter((d) => schedule.some((s) => s.weekday === d));
  const first = order.indexOf(sorted[0]);
  const last = order.indexOf(sorted[sorted.length - 1]);
  const isRange = sorted.length > 2 && last - first + 1 === sorted.length;
  const labels: string[] = isRange ? [days[sorted[0]], days[sorted[sorted.length - 1]]] : sorted.map((d) => days[d]);
  const hours = new Set(schedule.map((d) => `${d.startMin}-${d.endMin}`));
  return {
    days: labels,
    isRange,
    hours: hours.size === 1 ? `${time(schedule[0].startMin)}-${time(schedule[0].endMin)}` : null,
  };
}
