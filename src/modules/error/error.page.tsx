"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { useT } from "@/shared/i18n";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { error: Error & { digest?: string }; reset: () => void; scope?: "site" | "dashboard" }

// component
function ErrorPageComponent({ error, reset, scope = "site" }: IProps) {
  const t = useT();
  // hook
  useEffect(() => {
    console.error(error);
  }, [error]);

  // return
  return (
    <div className={`flex flex-col items-center justify-center gap-5 p-6 text-center ${scope === "site" ? "min-h-dvh" : "min-h-[60vh]"}`}>
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-warn">
        <AlertTriangle className="size-8" />
      </span>
      <div className="max-w-md space-y-2">
        <PageTitle>{t("Щось пішло не так")}</PageTitle>
        <p className="text-sm text-muted">
          {t("Сторінка не змогла завантажитись. Ваші дані в безпеці. Спробуйте ще раз, а якщо помилка повторюється, поверніться на головну.")}</p>
        {error.digest && <p className="text-xs text-muted">{t("Код помилки для підтримки:")}{" "}{t(error.digest)}</p>}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="size-4" /> {t("Спробувати ще раз")}</button>
        <Link href={scope === "dashboard" ? "/dashboard" : "/"} className="btn-outline">
          <Home className="size-4" /> {scope === "dashboard" ? t("До кабінету") : t("На головну")}
        </Link>
      </div>
    </div>
  );
}

export default ErrorPageComponent;
