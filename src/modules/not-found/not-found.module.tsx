import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { PageTitle } from "@/shared/ui";

// module
const NotFoundModule = async () => {
  const t = await getT();

  // return
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-brand">
        <Compass className="size-8" />
      </span>
      <div className="max-w-md space-y-2">
        <p className="text-sm font-medium text-brand">{t("Error 404")}</p>
        <PageTitle>{t("This page does not exist")}</PageTitle>
        <p className="text-sm text-muted">{t("The link may be outdated or contain a mistake. Start from the home page or book a session.")}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          <Home className="size-4" /> {t("To the home page")}</Link>
        <Link href="/dashboard/book" className="btn-outline">
          {t("Book now")}</Link>
      </div>
    </main>
  );
};

export default NotFoundModule;
