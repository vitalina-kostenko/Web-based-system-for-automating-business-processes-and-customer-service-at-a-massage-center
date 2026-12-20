import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// component
async function NotFoundPageComponent() {
  const t = await getT();
  // return
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-brand">
        <Compass className="size-8" />
      </span>
      <div className="max-w-md space-y-2">
        <p className="text-sm font-medium text-brand">{t("Помилка 404")}</p>
        <PageTitle>{t("Такої сторінки немає")}</PageTitle>
        <p className="text-sm text-muted">{t("Можливо, посилання застаріло або містить помилку. Почніть із головної або запишіться на сеанс.")}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          <Home className="size-4" /> {t("На головну")}</Link>
        <Link href="/dashboard/book" className="btn-outline">
          {t("Записатися")}</Link>
      </div>
    </div>
  );
}

export default NotFoundPageComponent;
