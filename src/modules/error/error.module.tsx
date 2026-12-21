"use client";

import { useEffect, type FC } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { useT } from "@/shared/i18n";
import { PageTitle } from "@/shared/ui";

// interface
interface IProps { error: Error & { digest?: string }; reset: () => void; scope?: "site" | "dashboard" }

// module
const ErrorModule: FC<Readonly<IProps>> = (props) => {
  const { error, reset, scope = "site" } = props;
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
        <PageTitle>{t("Something went wrong")}</PageTitle>
        <p className="text-sm text-muted">
          {t("The page could not load. Your data is safe. Try again, and if the error repeats, go back to the home page.")}</p>
        {error.digest && <p className="text-xs text-muted">{t("Error code for support:")}{" "}{t(error.digest)}</p>}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="size-4" /> {t("Try again")}</button>
        <Link href={scope === "dashboard" ? "/dashboard" : "/"} className="btn-outline">
          <Home className="size-4" /> {scope === "dashboard" ? t("To the dashboard") : t("To the home page")}
        </Link>
      </div>
    </div>
  );
};

export default ErrorModule;
