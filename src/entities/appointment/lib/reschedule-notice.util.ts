// interface
export type RescheduleNotice = { title: string; body: string; rows: { label: string; value: string }[] };
type Before = { serviceName: string; masterName: string; startsAt: Date };

// utils
const formatWhen = (date: Date) => date.toLocaleString("uk-UA", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** The text of the notice about a moved appointment: which visit it was, the old time and the new one. */
export function rescheduleNotice(before: Before, newStart: Date): RescheduleNotice {
  return {
    title: "Запис перенесено",
    body: `${before.serviceName}, майстер ${before.masterName}. Новий час очікує підтвердження.`,
    rows: [
      { label: "Було", value: formatWhen(before.startsAt) },
      { label: "Стало", value: formatWhen(newStart) },
    ],
  };
}
