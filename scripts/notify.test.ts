import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, renderEmail, safeUrl } from "@/shared/services/notify/email-template.util";
import { emailFor, telegramText } from "@/shared/services/notify/deliver.service";
import { absoluteLink } from "@/shared/services/notify/app-url.util";
import { settlementNotice } from "@/features/checkout/lib/settlement-notice.util";
import { actionMail } from "@/shared/services/mail/mail.service";

const withEnv = (env: Record<string, string | undefined>, run: () => void) => {
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(env)) value === undefined ? delete process.env[key] : (process.env[key] = value);
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(saved)) value === undefined ? delete process.env[key] : (process.env[key] = value);
  }
};

test("лист: HTML екранується, скрипт із даних не потрапляє в розмітку", () => {
  const { html } = renderEmail({ title: "<script>alert(1)</script>", intro: 'Привіт "друже" & <b>друзі</b>' });
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("&amp;"));
  assert.ok(!html.includes("<b>друзі"));
});

test("лист: кнопка лише для http(s), javascript: і data: відкидаються", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("data:text/html,<b>x</b>"), null);
  assert.equal(safeUrl("//evil.example"), null);
  assert.equal(safeUrl("https://calma.example/privacy"), "https://calma.example/privacy");
  const bad = renderEmail({ title: "t", intro: "i", button: { label: "Click", url: "javascript:alert(1)" } });
  assert.ok(!bad.html.includes("javascript:"));
  assert.ok(!bad.text.includes("javascript:"));
});

test("лист: адреса кнопки з лапкою не вирветься з атрибута", () => {
  const { html } = renderEmail({ title: "t", intro: "i", button: { label: "Go", url: 'https://a.example/?q="onmouseover="x' } });
  assert.ok(!html.includes('"onmouseover="x'));
  assert.ok(html.includes("&quot;onmouseover=&quot;x"));
});

test("лист: містить застереження проти фішингу в HTML і в текстовій версії", () => {
  const { html, text } = renderEmail({ title: "t", intro: "i" });
  assert.ok(html.includes("never asks for a password"));
  assert.ok(text.includes("never asks for a password"));
});

test("лист: рядки таблиці є і в HTML, і в тексті; кнопка показує повну адресу", () => {
  const { html, text } = renderEmail({
    title: "Оплата",
    intro: "Дякуємо",
    rows: [{ label: "Сума", value: "500 ₴" }],
    button: { label: "Гаманець", url: "https://calma.example/dashboard/wallet" },
  });
  assert.ok(html.includes("500 ₴") && html.includes("Сума"));
  assert.ok(text.includes("Сума: 500 ₴"));
  assert.ok(text.includes("Гаманець: https://calma.example/dashboard/wallet"));
  assert.ok(html.includes(">https://calma.example/dashboard/wallet<"), "повна адреса видима, щоб її можна було перевірити");
});

test("лист: переноси рядків у тексті стають <br>", () => {
  assert.ok(renderEmail({ title: "t", intro: "a\nb" }).html.includes("a<br>b"));
});

test("екранування: усі п'ять небезпечних символів", () => {
  assert.equal(escapeHtml(`<>&"'`), "&lt;&gt;&amp;&quot;&#39;");
});

test("посилання: відносний шлях стає абсолютним лише коли відома адреса сайту", () => {
  withEnv({ NEXT_PUBLIC_APP_URL: "https://calma.example/", BETTER_AUTH_URL: undefined }, () => {
    assert.equal(absoluteLink("/privacy#refunds"), "https://calma.example/privacy#refunds");
  });
  withEnv({ NEXT_PUBLIC_APP_URL: undefined, BETTER_AUTH_URL: "https://auth.example" }, () => {
    assert.equal(absoluteLink("/dashboard"), "https://auth.example/dashboard");
  });
  withEnv({ NEXT_PUBLIC_APP_URL: undefined, BETTER_AUTH_URL: undefined }, () => {
    assert.equal(absoluteLink("/dashboard"), "");
  });
});

test("посилання: чужий або небезпечний «шлях» не перетворюється на посилання", () => {
  withEnv({ NEXT_PUBLIC_APP_URL: "https://calma.example" }, () => {
    assert.equal(absoluteLink("https://evil.example"), "");
    assert.equal(absoluteLink("//evil.example"), "");
    assert.equal(absoluteLink("javascript:alert(1)"), "");
  });
});

test("Telegram і email отримують той самий зміст", () => {
  withEnv({ NEXT_PUBLIC_APP_URL: "https://calma.example" }, () => {
    const delivery = {
      title: "Пакет скасовано",
      body: "Повернено кошти",
      link: "/privacy#refunds",
      linkLabel: "Умови повернення",
      rows: [{ label: "Повернено", value: "5600 ₴" }],
    };
    const telegram = telegramText(delivery);
    const mail = emailFor("a@b.test", delivery);
    for (const part of ["Пакет скасовано", "Повернено кошти", "Повернено: 5600 ₴", "https://calma.example/privacy#refunds"]) {
      assert.ok(telegram.includes(part), `telegram: ${part}`);
      assert.ok(mail.text.includes(part), `email text: ${part}`);
    }
    assert.ok(mail.html!.includes("5600 ₴"));
    assert.equal(mail.subject, "Пакет скасовано");
    assert.equal(mail.to, "a@b.test");
  });
});

test("Telegram без адреси сайту не містить битого посилання", () => {
  withEnv({ NEXT_PUBLIC_APP_URL: undefined, BETTER_AUTH_URL: undefined }, () => {
    assert.ok(!telegramText({ title: "t", body: "b", link: "/x" }).includes("Відкрити"));
  });
});

test("повідомлення про оплату: успіх, скасування, відмова мають різні заголовки й ту саму суму", () => {
  const paid = settlementNotice("package", "paid", 1500);
  const cancelled = settlementNotice("package", "cancelled", 1500);
  const failed = settlementNotice("package", "failed", 1500);
  assert.equal(paid.title, "Payment succeeded");
  assert.equal(cancelled.title, "Payment cancelled");
  assert.equal(failed.title, "Payment failed");
  for (const notice of [paid, cancelled, failed]) assert.ok(notice.rows.some((row) => row.value === "1500 ₴"));
  assert.ok(failed.body.includes("no money was charged"));
});

test("повідомлення про оплату: для кожного призначення є посилання на розділ кабінету", () => {
  for (const purpose of ["topup", "appointment", "package", "support", "order"] as const) {
    assert.ok(settlementNotice(purpose, "paid", 1).link.startsWith("/dashboard/"), purpose);
  }
});

test("службові листи (пароль, пошта) теж у фірмовому шаблоні із застереженням", () => {
  const mail = actionMail("a@b.test", "Reset", "You asked to reset your password", "https://calma.example/reset?t=1", "Set password");
  assert.ok(mail.html!.includes("Set password"));
  assert.ok(mail.html!.includes("never asks for a password"));
  assert.ok(mail.text.includes("https://calma.example/reset?t=1"));
});
