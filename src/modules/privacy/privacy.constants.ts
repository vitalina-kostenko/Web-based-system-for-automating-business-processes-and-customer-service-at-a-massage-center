import { SITE_CONFIG } from "@/shared/constants/site.constants";

// constant
export const PRIVACY_UPDATED = "December 20, 2026";

// interface
export interface ISection { id: string; title: string; paragraphs?: string[]; items?: string[] }

// constant
export const SECTIONS: ISection[] = [
  {
    id: "who",
    title: "1. Who processes your data",
    paragraphs: [
      `The data controller is the administration of the massage centre "${SITE_CONFIG.name}" ("we"). We process data only to operate the online booking service and to serve clients.`,
      `For questions about your data, write to ${SITE_CONFIG.privacyEmail}. We reply within 30 days.`,
    ],
  },
  {
    id: "data",
    title: "2. What data we collect",
    items: [
      "Account: name, email, phone, password (we store only a hash), role, two-factor settings.",
      "Bookings and payments: services, masters, date and time, visit status, payment method, wallet transactions, purchased packages, orders in the partner shop. We do not store bank card numbers: payments are processed by the payment provider.",
      "Preferences: quiz answers (massage goal, intensity, frequency, time of day, city), habits and completion marks, auto-booking settings.",
      "Communication: messages in the chat with a master or support (stored encrypted), reviews and service ratings.",
      "Client reliability rating: the number of no-shows and late cancellations, the \"Top client\" rating, and masters' internal ratings, visible to other masters of the centre for work planning.",
      "Telegram: chat ID and username, only if you connected the bot yourself.",
      "Technical data: IP address and browser during sign-in and rate-limited actions (protection against password guessing and spam), account activity log (sign-in, email change, security settings change, deletion).",
      "Health: we do not collect diagnoses. If you write about how you feel in booking notes or in the chat, this data is encrypted, only your master and support use it, and you can delete it. After a visit the master can leave notes about the session: they are encrypted, only that master sees them, you see the advice for home and get all of them in your data export.",
    ],
  },
  {
    id: "purposes",
    title: "3. Why and on what basis",
    items: [
      "Performance of a contract (booking, payment, packages, support, chat): the service is impossible without this data.",
      "Your consent (Telegram connection, reminders, auto-booking, the matching quiz, reviews): it can be withdrawn at any time in your dashboard.",
      "Legitimate interest (protection against abuse and fraud, account security, tracking no-shows and late cancellations): we limit ourselves to the minimum of data.",
      "Compliance with legal requirements (accounting of payments and documents).",
    ],
  },
  {
    id: "recipients",
    title: "4. Who we share data with",
    paragraphs: ["We do not sell data and do not use it for third-party advertising. Data is received only by the providers without whom the service cannot work:"],
    items: [
      "Application hosting (Vercel) and database (Neon): storage and processing on our instructions.",
      "Email service (Resend): email confirmation, password recovery and security change notifications.",
      "Telegram: only if you connected the bot, we send you reminders.",
      "Payment provider: the amount and payment ID when paying by card.",
      "Shop partners: they see only what is handed to you at the centre; we do not share your contacts with them.",
      "Public authorities: only upon a lawful request.",
      "The centre's masters see your bookings with them, your preferences for the session and your reliability rating. The administrator sees bookings and transactions to run the centre. Support sees only the requests addressed to it.",
    ],
  },
  {
    id: "security",
    title: "5. How we protect data",
    items: [
      "Passwords are stored as a hash (scrypt); we cannot see or recover them.",
      "Phone, booking notes and chat messages are encrypted in the database with AES-256-GCM.",
      "Connections are protected by HTTPS (HSTS); the app has a content security policy (CSP) and clickjacking protection.",
      "Two-factor authentication is mandatory for staff and available to clients; email confirmation and password recovery use one-time links.",
      "Limits on the number of sign-in, booking, payment and message attempts; a security activity log.",
      "Daily encrypted backups are kept for 14 days.",
      "If a data breach threatens your rights, we will notify you and the supervisory authority within the time limits set by law.",
    ],
  },
  {
    id: "retention",
    title: "6. How long we keep data",
    items: [
      "Account and preferences: while the account is active. After the account is deleted, the profile, answers, habits, notifications, chats, reviews and Telegram link are erased.",
      "Past visits and payments stay in the records without your name, email and phone (needed for the centre's reporting).",
      "Backups: 14 days, then they are deleted. A deleted account disappears from backups within this period.",
      "One-time tokens (Telegram connection, password recovery): from 15 to 30 minutes.",
      "Security log: up to 12 months.",
    ],
  },
  {
    id: "rights",
    title: "7. Your rights",
    paragraphs: ["You can at any time:"],
    items: [
      "view and correct your data in your profile;",
      "download all your data as one file in your profile (the \"My data\" section);",
      "delete your account in your profile (irreversible; first use up the wallet balance, paid visits and packages, the steps are described on the profile page);",
      "withdraw consent: disconnect Telegram, turn off reminders and auto-booking, delete quiz answers;",
      "object to processing or restrict it by writing to us;",
      "complain to the Ukrainian Parliament Commissioner for Human Rights (the ombudsman) or to a court.",
    ],
  },
  {
    id: "cookies",
    title: "8. Cookies",
    paragraphs: [
      "We use only essential cookies: the sign-in session (HttpOnly, Secure, SameSite) and service security flags. There are no advertising or analytics cookies from third-party services, so no choice banner is needed. The theme is stored in your browser.",
    ],
  },
  {
    id: "children",
    title: "9. Children",
    paragraphs: ["The service is intended for adults. For people under 18, a booking is made by a parent or guardian. If you notice that a minor signed up without permission, write to us and we will delete the account."],
  },
  {
    id: "refunds",
    title: "11. Package cancellation and refunds",
    paragraphs: [
      "You can cancel an active package in the \"Wallet and packages\" section before it expires. We refund the value of the sessions you have not used yet.",
    ],
    items: [
      "Refund amount: the price paid for the package, in proportion to the regular value of the unused sessions. Example: if 1 of 8 sessions has taken place, seven eighths of the package price is refunded (when all sessions cost the same).",
      "Sessions that took place or are already booked count as used. If you cancel a booking before cancelling the package, the session returns to the package and is included in the refund.",
      "The money goes to your in-app wallet at the moment of cancellation, however you paid for the package. You can spend it on the center's services or products.",
      "If all sessions are used, there is nothing to refund and the package simply ends.",
      "A cancelled package cannot be restored, and it cannot be refunded again.",
      "For every cancellation we send a notification in your account and an email with a summary and a link to this section.",
      "Cancellation and refund data is kept in the payment records, like other wallet operations.",
    ],
  },
  {
    id: "changes",
    title: "12. Policy changes",
    paragraphs: [
      `Version dated ${PRIVACY_UPDATED}. If we change the rules significantly, we will notify you in your dashboard and by email before they take effect, and update the version date.`,
    ],
  },
];
