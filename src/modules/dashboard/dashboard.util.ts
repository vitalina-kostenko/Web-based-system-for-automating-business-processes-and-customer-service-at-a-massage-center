import type { IAppointmentView } from "@/entities/appointment";

// utils
export function revenueByDay(items: IAppointmentView[], now: Date, tag: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setDate(now.getDate() - (6 - index));

    const value = items
      .filter((i) => i.status === "completed" && i.startsAt.toDateString() === day.toDateString())
      .reduce((sum, i) => sum + i.price, 0);

    return { label: day.toLocaleDateString(tag, { weekday: "short" }), value };
  });
}

export function sumCompleted(items: IAppointmentView[]) {
  return items.filter((i) => i.status === "completed").reduce((sum, i) => sum + i.price, 0);
}
