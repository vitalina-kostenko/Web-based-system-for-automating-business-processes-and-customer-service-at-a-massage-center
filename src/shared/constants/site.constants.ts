export const SITE_CONFIG = {
  name: "Calma",
  description: "Online booking and management for a massage centre",
  workHours: { start: 9, end: 20, stepMin: 30 },
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? "privacy@calma.example",
  author: {
    name: "Vitalina Kostenko",
    university: "Cherkasy Bohdan Khmelnytsky National University",
    email: process.env.NEXT_PUBLIC_AUTHOR_EMAIL ?? "kostenko.vitalina1123@vu.cdu.edu.ua",
  },
  isClerkEnabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
};
