// interface
type Purpose = "topup" | "appointment" | "package" | "support" | "order";
type Outcome = "paid" | "failed" | "cancelled";
export type SettlementNotice = { title: string; body: string; link: string; linkLabel: string; rows: { label: string; value: string }[] };

// constant
const subjects: Record<Purpose, { what: string; link: string; linkLabel: string }> = {
  topup: { what: "Поповнення гаманця", link: "/dashboard/wallet", linkLabel: "Відкрити гаманець" },
  appointment: { what: "Оплата запису", link: "/dashboard/appointments", linkLabel: "Мої записи" },
  package: { what: "Покупка пакета", link: "/dashboard/wallet", linkLabel: "Мої пакети" },
  support: { what: "Підтримка в чаті", link: "/dashboard/messages", linkLabel: "Відкрити чат" },
  order: { what: "Замовлення в магазині", link: "/dashboard/shop", linkLabel: "Магазин" },
};

// utils
// The text of the email, Telegram and in-app message about a card payment that has just been settled.
export function settlementNotice(purpose: Purpose, outcome: Outcome, amount: number): SettlementNotice {
  const subject = subjects[purpose];
  const rows = [
    { label: "Призначення", value: subject.what },
    { label: "Сума", value: `${amount} ₴` },
  ];
  if (outcome === "paid") {
    return { title: "Оплата пройшла", body: `${subject.what}: ми отримали ${amount} ₴. Дякуємо!`, link: subject.link, linkLabel: subject.linkLabel, rows };
  }
  if (outcome === "cancelled") {
    return { title: "Оплату скасовано", body: `${subject.what}: платіж скасовано, гроші не списано.`, link: subject.link, linkLabel: subject.linkLabel, rows };
  }
  return { title: "Оплата не пройшла", body: `${subject.what}: платіж не вдався, гроші не списано. Спробуйте ще раз або оберіть інший спосіб оплати.`, link: subject.link, linkLabel: subject.linkLabel, rows };
}
