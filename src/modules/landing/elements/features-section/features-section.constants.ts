import { CalendarClock, Hourglass, Star, BellRing, UserRound, ShieldCheck } from "lucide-react";

// constant
// interface
export const FEATURES = [
  {
    icon: CalendarClock,
    title: "Smart booking",
    text: "The system shows only free slots, taking the treatment duration into account.",
  },
  {
    icon: Hourglass,
    title: "Waiting list",
    text: "No suitable time? Join the queue and get notified as soon as a slot frees up.",
  },
  {
    icon: Star,
    title: "Honest reviews",
    text: "You can rate a master only after a completed visit, so ratings are not inflated.",
  },
  {
    icon: BellRing,
    title: "Notifications",
    text: "Confirmations, changes and visit reminders arrive in your dashboard.",
  },
  {
    icon: UserRound,
    title: "Personal dashboard",
    text: "Visit history, statuses, rescheduling and cancellation, separately for each client.",
  },
  {
    icon: ShieldCheck,
    title: "Data security",
    text: "Secure authentication, access roles and verification of all actions on the server.",
  },
];
