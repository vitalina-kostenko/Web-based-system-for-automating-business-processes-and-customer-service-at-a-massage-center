import type { IClientSummary } from "@/entities/appointment";
import { LONG_ABSENCE_DAYS } from "@/modules/admin-clients/admin-clients.constants";
import { matchesText, type Filters } from "@/shared/utils/filters.util";

// constant
const DAY_MS = 86_400_000;

const STATES: Record<string, (client: IClientSummary, now: Date) => boolean> = {
  upcoming: (client) => Boolean(client.nextVisit),
  none: (client) => !client.nextVisit,
  away: (client, now) => !client.nextVisit && Boolean(client.lastVisit) && now.getTime() - client.lastVisit!.getTime() > LONG_ABSENCE_DAYS * DAY_MS,
};

const ORDERS: Record<string, (a: IClientSummary, b: IClientSummary) => number> = {
  spent: (a, b) => b.spent - a.spent,
  recent: (a, b) => (b.lastVisit?.getTime() ?? 0) - (a.lastVisit?.getTime() ?? 0),
  name: (a, b) => a.name.localeCompare(b.name, "uk"),
};

export function filterClients(clients: IClientSummary[], filters: Filters, now = new Date()) {
  const state = STATES[filters.visits];
  const order = ORDERS[filters.sort];

  const found = clients.filter(
    (client) => matchesText(filters.q, client.name, client.email) && (!filters.tier || client.reliability.tier === filters.tier) && (!state || state(client, now)),
  );

  return order ? found.sort(order) : found;
}
