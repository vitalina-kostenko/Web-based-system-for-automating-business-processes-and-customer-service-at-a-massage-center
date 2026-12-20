import Link from "next/link";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import type { IRecommendation } from "@/entities/service";
import { GOAL_LABELS } from "@/shared/constants/wellness.constants";
import { formatPrice } from "@/shared/utils/format.util";
import { Badge, Card } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { EmptyStateComponent } from "@/shared/components";

// interface
interface IPickedService { id: string; name: string; category: string; tags: string[]; description: string; durationMin: number; price: number }
interface IProps { picks: IRecommendation<IPickedService>[] }

// component
async function ServicePicksComponent({ picks }: IProps) {
  const t = await getT();
  // return
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-brand" /> {t("Підібрано для вас")}</h2>
        <Link href="/dashboard/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
          {t("Переглянути всі масажі")} <ArrowRight className="size-4" />
        </Link>
      </div>
      {picks.length === 0 ? (
        <EmptyStateComponent>
        {t("Під ці відповіді поки немає послуги в каталозі. Запишіться на консультацію, і майстер підбере програму.")}</EmptyStateComponent>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {picks.map(({ service, matchedGoals }, index) => (
            <Card as="article" className="flex flex-col gap-3" key={service.id}>
              <div className="flex items-center justify-between">
                <Badge>{t(service.category)}</Badge>
                {index === 0 && <Badge tone="success">{t("Найкращий збіг")}</Badge>}
              </div>
              <h3 className="text-lg font-semibold">{t(service.name)}</h3>
              <p className="text-sm text-muted">{t(service.description)}</p>
              <p className="flex-1 text-sm">
                <span className="text-muted">{t("Підходить, щоб:")}{" "}</span>
                {matchedGoals.map((goal) => t(GOAL_LABELS[goal]).toLowerCase()).join(", ")}
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted">
                  <Clock className="size-4" /> {service.durationMin} {t("хв")}</span>
                <span className="font-semibold">{formatPrice(service.price)}</span>
              </div>
              <Link href={`/dashboard/book?service=${service.id}`} className="btn-primary">
                {t("Записатись")}</Link>
              <Link
                href={`/dashboard/services?open=${service.id}`}
                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-brand hover:underline"
              >
                {t("Деталі та протипоказання")} <ArrowRight className="size-4" />
              </Link>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export default ServicePicksComponent;
