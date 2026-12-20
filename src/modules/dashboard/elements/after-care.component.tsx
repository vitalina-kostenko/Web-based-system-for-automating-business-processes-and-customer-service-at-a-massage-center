import Link from "next/link";
import { HeartHandshake, Moon, ShoppingBag, Sun } from "lucide-react";
import { routineFor } from "@/entities/service/client";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
interface IProps { name: string; serviceName: string; serviceId: string }

// component
async function AfterCareComponent({ name, serviceName, serviceId }: IProps) {
  const t = await getT();
  const routine = routineFor(serviceName);
  if (!routine) return null;
  // return
  return (
    <Card as="section" className="space-y-4">
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-sm font-medium text-brand">
          <HeartHandshake className="size-4" /> {t("Поради від лікаря")}
        </p>
        <h2 className="font-display text-2xl font-semibold leading-tight">{t("Ви були на масажі «{service}»", { service: t(serviceName) })}</h2>
        <p className="text-sm text-muted">{t("{name}, ось що лікар радить зробити вранці чи ввечері, щоб ефект тримався довше.", { name: name.split(" ")[0] })}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-soft p-4">
          <p className="flex items-center gap-2 text-sm font-semibold"><Sun className="size-4 text-brand" /> {t("Вранці")}</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted">
            {routine.morning.map((item) => <li key={item}>{t(item)}</li>)}
          </ul>
        </div>
        <div className="rounded-xl bg-soft p-4">
          <p className="flex items-center gap-2 text-sm font-semibold"><Moon className="size-4 text-brand" /> {t("Ввечері")}</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted">
            {routine.evening.map((item) => <li key={item}>{t(item)}</li>)}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/dashboard/services?open=${serviceId}`} className="btn-outline text-sm">{t("Докладніше про процедуру")}</Link>
        <Link href={`/dashboard/shop?category=${routine.shop}`} className="btn-outline text-sm"><ShoppingBag className="size-4" /> {t("Підібрати в магазині")}</Link>
      </div>
    </Card>
  );
}

export default AfterCareComponent;
