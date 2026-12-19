import type { AppointmentView } from "../model/appointment.types";

// interface
export type ClientSummary = {
  email: string;
  name: string;
  visits: number;
  spent: number;
  lastVisit: Date | null;
  nextVisit: Date | null;
};

// Клієнтська база з записів: скасовані не рахуються як візити, витрати — лише за завершені.
export function summarizeClients(items: AppointmentView[], now = new Date()): ClientSummary[] {
  const clients = new Map<string, ClientSummary>();
  for (const item of items) {
    const entry = clients.get(item.clientEmail) ?? {
      email: item.clientEmail,
      name: item.clientName,
      visits: 0,
      spent: 0,
      lastVisit: null,
      nextVisit: null,
    };
    if (item.status !== "cancelled") {
      entry.visits += 1;
      if (item.startsAt <= now && (!entry.lastVisit || item.startsAt > entry.lastVisit)) entry.lastVisit = item.startsAt;
      if (item.startsAt > now && (!entry.nextVisit || item.startsAt < entry.nextVisit)) entry.nextVisit = item.startsAt;
    }
    if (item.status === "completed") entry.spent += item.price;
    clients.set(item.clientEmail, entry);
  }
  return [...clients.values()].sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name, "uk"));
}

// Записи на сьогодні (без скасованих) у порядку часу.
export function splitByDay(items: AppointmentView[], now = new Date()) {
  const today = items
    .filter((item) => item.status !== "cancelled" && item.startsAt.toDateString() === now.toDateString())
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const upcoming = items
    .filter((item) => item.status !== "cancelled" && item.startsAt > now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return { today, upcoming };
}
