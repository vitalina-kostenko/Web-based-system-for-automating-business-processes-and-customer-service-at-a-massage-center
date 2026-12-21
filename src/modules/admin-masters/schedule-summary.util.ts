// interface
interface IDay { weekday: number; startMin: number; endMin: number }

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function summarizeSchedule(schedule: IDay[]) {
  if (!schedule.length) return null;
  const sorted = ORDER.filter((d) => schedule.some((s) => s.weekday === d));
  const first = ORDER.indexOf(sorted[0]);
  const last = ORDER.indexOf(sorted[sorted.length - 1]);
  const isRange = sorted.length > 2 && last - first + 1 === sorted.length;
  const labels: string[] = isRange ? [DAYS[sorted[0]], DAYS[sorted[sorted.length - 1]]] : sorted.map((d) => DAYS[d]);
  const hours = new Set(schedule.map((d) => `${d.startMin}-${d.endMin}`));

  return {
    days: labels,
    isRange,
    hours: hours.size === 1 ? `${time(schedule[0].startMin)}-${time(schedule[0].endMin)}` : null,
  };
}
