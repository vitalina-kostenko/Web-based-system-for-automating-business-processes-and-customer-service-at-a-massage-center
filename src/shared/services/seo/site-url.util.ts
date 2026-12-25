import { appUrl } from "@/shared/services/notify/app-url.util";

// utils
export function siteUrl() {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return appUrl() || (production ? `https://${production}` : "http://localhost:3000");
}

export function isIndexable() {
  return process.env.VERCEL_ENV !== "preview";
}
