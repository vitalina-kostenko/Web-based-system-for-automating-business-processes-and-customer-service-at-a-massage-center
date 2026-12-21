// utils
export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");

export function absoluteLink(path: string) {
  const base = appUrl();

  return base && path.startsWith("/") && !path.startsWith("//") ? `${base}${path}` : "";
}
