import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { STEPS } from "@/modules/landing/elements/steps-section/steps-section.constants";

// interface
// component
const StepsSectionComponent = async () => {
  const t = await getT();

  // return
  return (
    <section id="how" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-2">{t("How it works")}</h2>
      <p className="mb-8 text-sm text-muted">
        {t("Online booking without calls: round the clock and in real time.")}</p>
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
};

export default StepsSectionComponent;
