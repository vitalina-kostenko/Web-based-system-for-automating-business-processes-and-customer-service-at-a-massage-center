export const siteConfig = {
  name: "Calma",
  description: "Онлайн-запис та керування масажним центром",
  workHours: { start: 9, end: 20, stepMin: 30 },
  /** Контакти для питань про персональні дані. Задайте реальні перед запуском. */
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? "privacy@calma.example",
  isClerkEnabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
};
