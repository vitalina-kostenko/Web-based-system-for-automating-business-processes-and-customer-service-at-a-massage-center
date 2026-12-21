// interface
export interface IRescheduleNotice { title: string; body: string; rows: { label: string; value: string }[] }
interface IBefore { serviceName: string; masterName: string; startsAt: Date }

// utils
const formatWhen = (date: Date) => date.toLocaleString("uk-UA", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function rescheduleNotice(before: IBefore, newStart: Date): IRescheduleNotice {
  return {
    title: "Booking rescheduled",
    body: `${before.serviceName}, master ${before.masterName}. The new time is awaiting confirmation.`,
    rows: [
      { label: "Was", value: formatWhen(before.startsAt) },
      { label: "Now", value: formatWhen(newStart) },
    ],
  };
}
