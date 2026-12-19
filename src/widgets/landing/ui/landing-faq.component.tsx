import { ChevronDown } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";

// interface
const questions = [
  {
    q: "Чи можна скасувати або перенести запис?",
    a: "Так. У розділі «Мої записи» можна скасувати або перенести візит на інший вільний час, доки він не розпочався.",
  },
  {
    q: "Що робити, якщо потрібного часу немає?",
    a: "Приєднайтесь до листа очікування: якщо хтось скасує запис, ви отримаєте сповіщення про вільний слот.",
  },
  {
    q: "Як працює знижка?",
    a: "За кожен візит нараховуються бали лояльності, а рівень дає постійну знижку. Додатково можна застосувати промокод.",
  },
  {
    q: "Чи безпечні мої дані?",
    a: "Доступ захищений авторизацією й ролями, а всі дії перевіряються на сервері. Ви бачите лише свої записи.",
  },
];

// component
export async function LandingFaq() {
  const t = await getT();
  // return
  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-12">
      <h2 className="page-title mb-6">{t("Часті запитання")}</h2>
      <div className="space-y-3">
        {questions.map(({ q, a }) => (
          <details key={q} className="card group p-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-medium">
              {t(q)}
              <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5 text-sm text-muted">{t(a)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
