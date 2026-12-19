import type { AppointmentStatus } from "../model/appointment.types";

// interface
export type ReliabilityTier = "top" | "reliable" | "regular" | "prepay";
export type Reliability = {
  tier: ReliabilityTier;
  score: number;
  completed: number;
  noShows: number;
  lateCancels: number;
  lateArrivals: number;
};
type VisitRecord = { status: AppointmentStatus; startsAt: Date; lateCancel?: boolean; arrivedLate?: boolean };

export const reliabilityLabels: Record<ReliabilityTier, { title: string; hint: string }> = {
  top: { title: "Топ-клієнт", hint: "Жодної неявки, пізнього скасування чи запізнення" },
  reliable: { title: "Надійний клієнт", hint: "Майже завжди приходить вчасно" },
  regular: { title: "Клієнт", hint: "Рейтинг росте з кожним вчасним візитом" },
  prepay: { title: "Потрібна передоплата", hint: "Через неявки запис можливий лише з оплатою наперед" },
};

const YEAR = 365 * 86_400_000;

/**
 * Рейтинг надійності за останні 12 місяців: 100 балів мінус 25 за неявку,
 * 10 за скасування менш ніж за 24 год і 5 за запізнення.
 * «Топ-клієнт»: щонайменше 3 візити й жодного порушення.
 */
export function computeReliability(visits: VisitRecord[], now = new Date()): Reliability {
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
