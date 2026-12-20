import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import nextConfig from "../next.config";
import { enDictionary as en } from "../src/shared/i18n/dictionaries/en.dictionary";
import { ruDictionary as ru } from "../src/shared/i18n/dictionaries/ru.dictionary";

async function headersOf(source: string) {
  const rules = (await nextConfig.headers?.()) ?? [];
  return Object.fromEntries(rules.filter((rule) => rule.source === source).flatMap((rule) => rule.headers.map((h) => [h.key, h.value])));
}

test("заголовки: набір базового захисту присутній для всіх сторінок", async () => {
  const all = await headersOf("/:path*");
  assert.match(all["Strict-Transport-Security"] ?? "", /max-age=63072000.*includeSubDomains/);
  assert.equal(all["X-Frame-Options"], "DENY");
  assert.equal(all["X-Content-Type-Options"], "nosniff");
  assert.match(all["Referrer-Policy"] ?? "", /strict-origin/);
  assert.match(all["Permissions-Policy"] ?? "", /camera=\(\)/);
  assert.equal(all["Cross-Origin-Opener-Policy"], "same-origin");
  assert.equal(all["X-Permitted-Cross-Domain-Policies"], "none");
});

test("CSP: заборонені плагіни, чужі форми, вбудовування на інших сайтах і зміна base", async () => {
  const csp = (await headersOf("/:path*"))["Content-Security-Policy"] ?? "";
  for (const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) {
    assert.ok(csp.includes(rule), rule);
  }
  assert.ok(!/script-src[^;]*\*(?!\.)/.test(csp), "без wildcard у script-src");
});

test("кеш: кабінет і API не кешуються спільними кешами", async () => {
  assert.match((await headersOf("/dashboard/:path*"))["Cache-Control"] ?? "", /no-store/);
  assert.match((await headersOf("/api/:path*"))["Cache-Control"] ?? "", /no-store/);
});

test("security.txt: є контакт і не прострочений", () => {
  const text = readFileSync("public/.well-known/security.txt", "utf8");
  assert.match(text, /^Contact: mailto:.+@.+/m);
  const expires = /^Expires: (.+)$/m.exec(text)?.[1];
  assert.ok(expires && new Date(expires).getTime() > Date.now(), "Expires у майбутньому");
});

test("політика: є розділ про повернення коштів з якорем refunds, на який веде посилання зі скасування", () => {
  const page = readFileSync("src/modules/privacy/privacy.page.tsx", "utf8");
  assert.match(page, /id: "refunds"/);
  const button = readFileSync("src/features/purchase/ui/cancel-package.component.tsx", "utf8");
  assert.match(button, /\/privacy#refunds/);
  const action = readFileSync("src/features/purchase/api/purchase.actions.ts", "utf8");
  assert.match(action, /\/privacy#refunds/);
});

test("переклади: усі нові рядки скасування й безпеки є в en і ru", () => {
  const keys = [
    "Скасувати пакет і повернути кошти",
    "Так, скасувати",
    "Залишити пакет",
    "11. Скасування пакета й повернення коштів",
    "Перед входом перевірте адресу сайту у вікні браузера. Calma ніколи не просить пароль чи код у листах або месенджерах.",
    "Докладніше про товар",
    "Усі майстри",
  ];
  for (const key of keys) {
    assert.ok(en[key], `en: ${key}`);
    assert.ok(ru[key], `ru: ${key}`);
  }
});

test("шаблони листів не містять довгого тире", () => {
  for (const file of ["src/shared/services/notify/email-template.util.ts", "src/features/checkout/lib/settlement-notice.util.ts"]) {
    assert.ok(!readFileSync(file, "utf8").includes("—"), file);
  }
});
