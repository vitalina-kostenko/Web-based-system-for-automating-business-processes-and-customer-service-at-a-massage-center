import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { FEATURES } from "@/modules/landing/elements/features-section/features-section.constants";

// interface
// component
const FeaturesSectionComponent = async () => {
  const t = await getT();

  // return
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-8">{t("Why Calma")}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <Card className="space-y-3" key={title}>
            <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-brand">
              <Icon className="size-5" />
            </span>
            <h3 className="font-semibold">{t(title)}</h3>
            <p className="text-sm text-muted">{t(text)}</p>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default FeaturesSectionComponent;
