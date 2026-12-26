import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import proxy from "../proxy";
import { isPublicPath, LOCALE_HEADER, localizePath, splitLocale } from "@/shared/i18n/locale-path.util";
import { makeT } from "@/shared/i18n/translate.util";
import { languageLinks, pageMeta, shorten } from "@/shared/services/seo/page-meta.util";
import { toJsonLd } from "@/shared/services/seo/structured-data.util";

const visit = (path: string, headers: Record<string, string> = {}) =>
  (proxy as (request: NextRequest) => Response)(new NextRequest(`https://calma.test${path}`, { headers }));

test("language addresses: split and build are inverse, the default language has no prefix", () => {
  assert.equal(localizePath("/", "uk"), "/uk");
  assert.equal(localizePath("/#faq", "uk"), "/uk#faq");
  assert.equal(localizePath("/masters?city=1", "ru"), "/ru/masters?city=1");
  assert.equal(localizePath("/masters", "en"), "/masters");
  assert.deepEqual(splitLocale("/uk/masters/7"), { locale: "uk", path: "/masters/7" });
  assert.deepEqual(splitLocale("/uk"), { locale: "uk", path: "/" });
  assert.deepEqual(splitLocale("/masters"), { locale: null, path: "/masters" });
});

test("private pages never get a language address", () => {
  for (const path of ["/dashboard", "/sign-in", "/api/sync", "/masters/1/edit"]) {
    assert.equal(isPublicPath(path), false, path);
    assert.equal(localizePath(path, "uk"), path);
  }
});

test("proxy: a public language address is rewritten, others are redirected to the plain address", () => {
  const page = visit("/uk/masters?city=1");
  assert.equal(page.headers.get("x-middleware-rewrite"), "https://calma.test/masters?city=1");
  assert.match(page.headers.get("set-cookie") ?? "", /calma-locale=uk/);
  assert.equal(visit("/uk/sign-in").headers.get("location"), "https://calma.test/sign-in");
  assert.equal(visit("/en/masters").headers.get("location"), "https://calma.test/masters");
});

test("proxy: a redirect cannot leave the site and the language header cannot be forged", () => {
  assert.equal(new URL(visit("/uk//evil.test").headers.get("location") ?? "").host, "calma.test");
  const page = visit("/", { [LOCALE_HEADER]: "ru" });
  assert.doesNotMatch(page.headers.get("x-middleware-override-headers") ?? "", new RegExp(LOCALE_HEADER));
});

test("page metadata: canonical, all languages and a short description", () => {
  const meta = pageMeta({ path: "/masters", locale: "uk", t: makeT("uk"), title: "Title", description: "word ".repeat(80) });
  assert.equal(meta.alternates?.canonical, "/uk/masters");
  assert.deepEqual(languageLinks("/masters"), { en: "/masters", uk: "/uk/masters", ru: "/ru/masters", "x-default": "/masters" });
  assert.ok((meta.description ?? "").length <= 160);
  assert.equal(shorten("short text"), "short text");
});

test("structured data cannot close the script tag", () => {
  const text = toJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!text.includes("<"));
  assert.deepEqual(JSON.parse(text), { name: "</script><script>alert(1)</script>" });
});
