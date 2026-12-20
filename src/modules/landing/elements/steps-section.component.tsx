import { CalendarCheck, Sparkles, UserRound } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
const STEPS = [
  {
    icon: Sparkles,
    title: "Оберіть послугу",
    text: "Від класичного масажу до релакс-програм - з ціною та тривалістю наперед.",
  },
  {
    icon: UserRound,
    title: "Оберіть свого майстра",
    text: "Дивіться спеціалізацію й рейтинг та записуйтесь до того, кому довіряєте.",
  },
  {
    icon: CalendarCheck,
    title: "Підтвердіть час",
    text: "Бачите лише вільні слоти. Без дзвінків, без очікування відповіді.",
  },
];

// component
async function StepsSectionComponent() {
  const t = await getT();
  // return
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-2">{t("Як це працює")}</h2>
      <p className="mb-8 text-sm text-muted">
        {t("Онлайн-запис без дзвінків: цілодобово й у реальному часі.")}</p>
      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <Card as="li" className="relative space-y-3" key={title}>
            <span className="absolute right-5 top-4 text-4xl font-semibold text-border">
              {i + 1}
            </span>
            <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-brand">
              <Icon className="size-5" />
            </span>
            <h3 className="font-semibold">{t(title)}</h3>
            <p className="text-sm text-muted">{t(text)}</p>
          </Card>
        ))}
      </ol>
    </section>
  );
}

export default StepsSectionComponent;
