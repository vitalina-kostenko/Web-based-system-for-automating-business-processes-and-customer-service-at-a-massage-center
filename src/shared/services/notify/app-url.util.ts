// utils
export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");

/** Turns a site path into an absolute link, or returns an empty string when the site address is unknown. */
export function absoluteLink(path: string) {
  const base = appUrl();
  return base && path.startsWith("/") && !path.startsWith("//") ? `${base}${path}` : "";
}
