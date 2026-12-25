import { ChevronDown } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { faqSchema } from "@/shared/services/seo/structured-data.util";
import { Card, JsonLd } from "@/shared/ui";
import { QUESTIONS } from "@/modules/landing/elements/faq-section/faq-section.constants";

// interface
// component
const FaqSectionComponent = async () => {
  const t = await getT();

  // return
  return (
    <section id="faq" className="mx-auto max-w-6xl px-4 py-12">
      <JsonLd data={faqSchema(QUESTIONS.map(({ q, a }) => ({ q: t(q), a: t(a) })))} />
      <h2 className="page-title mb-6">{t("Frequently asked questions")}</h2>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {QUESTIONS.map(({ q, a }) => (
          <Card as="details" className="group p-0" key={q}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-medium">
              {t(q)}
              <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5 text-sm text-muted">{t(a)}</p>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default FaqSectionComponent;
