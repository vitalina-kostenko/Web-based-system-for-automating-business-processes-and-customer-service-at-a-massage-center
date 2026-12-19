import Link from "next/link";
import { Clock, Sparkles } from "lucide-react";
import type { Recommendation } from "@/entities/service";
import { goalLabels } from "@/shared/constants/wellness.constants";
import { formatPrice } from "@/shared/utils/format.util";
import { Badge } from "@/shared/ui";

// interface
type PickedService = { id: string; name: string; category: string; tags: string[]; description: string; durationMin: number; price: number };
type ServicePicksProps = { picks: Recommendation<PickedService>[] };

// component
export function ServicePicks({ picks }: ServicePicksProps) {
  // return
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-brand" /> Підібрано для вас
      </h2>
      {picks.length === 0 ? (
        <p className="card text-sm text-muted">
          Під ці відповіді поки немає послуги в каталозі. Запишіться на консультацію, і майстер підбере програму.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {picks.map(({ service, matchedGoals }, index) => (
            <article key={service.id} className="card flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <Badge>{service.category}</Badge>
                {index === 0 && <Badge tone="success">Найкращий збіг</Badge>}
              </div>
              <h3 className="text-lg font-semibold">{service.name}</h3>
              <p className="text-sm text-muted">{service.description}</p>
              <p className="flex-1 text-sm">
                <span className="text-muted">Підходить, щоб: </span>
                {matchedGoals.map((goal) => goalLabels[goal].toLowerCase()).join(", ")}
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted">
                  <Clock className="size-4" /> {service.durationMin} хв
                </span>
                <span className="font-semibold">{formatPrice(service.price)}</span>
              </div>
              <Link href={`/dashboard/book?service=${service.id}`} className="btn-primary">
                Записатись
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
