import type { IAppointmentView } from "@/entities/appointment/model/appointment.types";
import { computeReliability, type IReliability } from "@/entities/appointment/lib/reliability.util";

// interface
export interface IClientSummary {
  clientId: string;
  email: string;
  name: string;
  visits: number;
  spent: number;
  lastVisit: Date | null;
  nextVisit: Date | null;
  reliability: IReliability;
}

export function summarizeClients(items: IAppointmentView[], now = new Date()): IClientSummary[] {
  const clients = new Map<string, IClientSummary>();
  const history = new Map<string, IAppointmentView[]>();

  for (const item of items) {
    history.set(item.clientEmail, [...(history.get(item.clientEmail) ?? []), item]);

    const entry = clients.get(item.clientEmail) ?? {
      clientId: item.clientId,
      email: item.clientEmail,
      name: item.clientName,
      visits: 0,
      spent: 0,
      lastVisit: null,
      nextVisit: null,
      reliability: computeReliability([], now),
    };

    if (item.status !== "cancelled" && item.status !== "no_show") {
      entry.visits += 1;
      if (item.startsAt <= now && (!entry.lastVisit || item.startsAt > entry.lastVisit)) entry.lastVisit = item.startsAt;
      if (item.startsAt > now && (!entry.nextVisit || item.startsAt < entry.nextVisit)) entry.nextVisit = item.startsAt;
    }

    if (item.status === "completed") entry.spent += item.price;
    clients.set(item.clientEmail, entry);
  }

  for (const [email, entry] of clients) entry.reliability = computeReliability(history.get(email) ?? [], now);

  return [...clients.values()].sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name, "uk"));
}

export function splitByDay(items: IAppointmentView[], now = new Date()) {
  const today = items
    .filter((item) => item.status !== "cancelled" && item.startsAt.toDateString() === now.toDateString())
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  const upcoming = items
    .filter((item) => item.status !== "cancelled" && item.startsAt > now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  return { today, upcoming };
}
