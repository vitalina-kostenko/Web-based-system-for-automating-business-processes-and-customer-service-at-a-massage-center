import type { AppointmentStatus } from "@/entities/appointment/model/appointment.types";

// interface
export type ReliabilityTier = "top" | "reliable" | "regular" | "prepay";

export interface IReliability {
  tier: ReliabilityTier;
  score: number;
  completed: number;
  noShows: number;
  lateCancels: number;
  lateArrivals: number;
}

interface IVisitRecord { status: AppointmentStatus; startsAt: Date; lateCancel?: boolean; arrivedLate?: boolean }

export const RELIABILITY_LABELS: Record<ReliabilityTier, { title: string; hint: string }> = {
  top: { title: "Top client", hint: "No no-shows, late cancellations or late arrivals" },
  reliable: { title: "Reliable client", hint: "Almost always arrives on time" },
  regular: { title: "Client", hint: "Your rating grows with every on-time visit" },
  prepay: { title: "Prepayment required", hint: "Because of no-shows, booking is only possible with prepayment" },
};

const YEAR = 365 * 86_400_000;

export function computeReliability(visits: IVisitRecord[], now = new Date()): IReliability {
  const recent = visits.filter((visit) => now.getTime() - visit.startsAt.getTime() < YEAR);
  const completed = recent.filter((v) => v.status === "completed").length;
  const noShows = recent.filter((v) => v.status === "no_show").length;
  const lateCancels = recent.filter((v) => v.status === "cancelled" && v.lateCancel).length;
  const lateArrivals = recent.filter((v) => v.status === "completed" && v.arrivedLate).length;
  const score = Math.max(0, 100 - noShows * 25 - lateCancels * 10 - lateArrivals * 5);
  const clean = noShows + lateCancels + lateArrivals === 0;

  const tier: ReliabilityTier =
    completed >= 3 && clean ? "top" : score >= 80 ? "reliable" : score >= 50 ? "regular" : "prepay";

  return { tier, score, completed, noShows, lateCancels, lateArrivals };
}

export function isLateCancel(startsAt: Date, now = new Date(), hours = 24) {
  return startsAt.getTime() - now.getTime() < hours * 3_600_000;
}
