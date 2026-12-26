import type { AppointmentStatus } from "@/entities/appointment/client";

// constant
const DAY_MS = 24 * 3_600_000;

export function statusQuestion(next: AppointmentStatus, canManage: boolean, startsAt?: Date, now = Date.now()) {
  if (next === "no_show") {
    return { title: "Mark as no-show?", text: "An unpaid visit will be charged to the client's wallet. This cannot be undone.", confirm: "Mark as no-show", danger: true };
  }

  if (next !== "cancelled") return null;
  if (canManage) return { title: "Cancel this booking?", text: "The client will get a message, and paid money will go back to their wallet.", confirm: "Yes, cancel", cancel: "Keep the booking", danger: true };
  const late = startsAt && startsAt.getTime() - now < DAY_MS;

  return {
    title: "Cancel this booking?",
    text: late
      ? "The visit is in less than 24 hours, so cancelling will lower your reliability rating. Paid money will go back to your wallet."
      : "The time will become free for other clients. Paid money will go back to your wallet.",
    confirm: "Yes, cancel",
    cancel: "Keep the booking",
    danger: true,
  };
}
