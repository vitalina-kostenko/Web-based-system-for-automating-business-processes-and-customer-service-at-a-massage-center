// interface
export interface IRescheduleNotice { title: string; body: string; rows: { label: string; value: string }[] }
interface IBefore { serviceName: string; masterName: string; startsAt: Date }

// utils
const formatWhen = (date: Date) => date.toLocaleString("uk-UA", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function rescheduleNotice(before: IBefore, newStart: Date): IRescheduleNotice {
  return {
    title: "Запис перенесено",
    body: `${before.serviceName}, майстер ${before.masterName}. Новий час очікує підтвердження.`,
    rows: [
      { label: "Було", value: formatWhen(before.startsAt) },
      { label: "Стало", value: formatWhen(newStart) },
    ],
  };
}
