import { NextResponse, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { isPublicPath, LOCALE_HEADER, splitLocale } from "@/shared/i18n/locale-path.util";
import { DEFAULT_LOCALE, LOCALE_COOKIE } from "@/shared/i18n/locales.constants";

const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

function localize(request: NextRequest) {
  const { locale, path } = splitLocale(request.nextUrl.pathname);
  const headers = new Headers(request.headers);
  headers.delete(LOCALE_HEADER);
  if (!locale) return NextResponse.next({ request: { headers } });

  const url = request.nextUrl.clone();
  url.pathname = path;
  const redirect = locale === DEFAULT_LOCALE || !isPublicPath(path);
  headers.set(LOCALE_HEADER, locale);
  const response = redirect ? NextResponse.redirect(url) : NextResponse.rewrite(url, { request: { headers } });

  if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }

  return response;
}

export default clerkEnabled ? clerkMiddleware((_auth, request) => localize(request)) : localize;

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)", "/(api|trpc)(.*)"],
};
